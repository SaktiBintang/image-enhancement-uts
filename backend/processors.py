"""Implementasi metode peningkatan kualitas citra (grayscale 8-bit)."""
from __future__ import annotations

from typing import Callable, Dict, Optional, Tuple

import cv2
import numpy as np


def _f(p: dict, key: str, default: float) -> float:
    try:
        return float(p.get(key, default))
    except (TypeError, ValueError):
        return float(default)


def _odd_kernel(p: dict, default: int = 3) -> int:
    k = max(1, int(_f(p, "kernel_size", default)))
    return k if k % 2 == 1 else k + 1


def _clip8(a: np.ndarray) -> np.ndarray:
    return np.clip(np.rint(a), 0, 255).astype(np.uint8)


def _norm8(a: np.ndarray) -> np.ndarray:
    """Normalisasi min-max ke 0..255."""
    a = a.astype(np.float64)
    lo, hi = a.min(), a.max()
    if hi - lo < 1e-12:
        return np.zeros(a.shape, np.uint8)
    return _clip8((a - lo) / (hi - lo) * 255.0)


# ------------------------------------------------------------ Point processing
def brightness_contrast(img, p):
    """g = alpha * f + beta."""
    return _clip8(_f(p, "contrast", 1.0) * img.astype(np.float64) + _f(p, "brightness", 0.0))


def negative(img, p):
    """g = 255 - f."""
    return 255 - img


def log_transform(img, p):
    """g = c * log(1 + f), diskalakan agar f=255 -> 255 saat c=1."""
    c = _f(p, "c", 1.0)
    return _clip8(c * (255.0 / np.log(256.0)) * np.log1p(img.astype(np.float64)))


def gamma(img, p):
    """g = c * 255 * (f/255)^gamma."""
    g = max(_f(p, "gamma", 1.0), 1e-3)
    c = _f(p, "c", 1.0)
    return _clip8(c * 255.0 * (img.astype(np.float64) / 255.0) ** g)


def contrast_stretching(img, p):
    """Peregangan linear [r1, r2] -> [0, 255]; mode minmax atau percentile."""
    f = img.astype(np.float64)
    if p.get("mode", "minmax") == "percentile":
        r1, r2 = np.percentile(img, [_f(p, "low_percentile", 2.0), _f(p, "high_percentile", 98.0)])
    else:
        r1, r2 = float(img.min()), float(img.max())
    if r2 - r1 < 1e-9:
        return img.copy()
    return _clip8((f - r1) / (r2 - r1) * 255.0)


# ------------------------------------------------------------ Histogram equalization
def histogram_equalization(img, p):
    if p.get("eq_type", "global") == "clahe":
        clip = max(_f(p, "clip_limit", 2.0), 0.1)
        tile = max(int(_f(p, "tile_size", 8)), 1)
        return cv2.createCLAHE(clipLimit=clip, tileGridSize=(tile, tile)).apply(img)
    return cv2.equalizeHist(img)


# ------------------------------------------------------------ Smoothing
def mean_filter(img, p):
    k = _odd_kernel(p)
    return cv2.blur(img, (k, k), borderType=cv2.BORDER_REFLECT_101)


def gaussian_filter(img, p):
    k = _odd_kernel(p)
    return cv2.GaussianBlur(img, (k, k), sigmaX=_f(p, "sigma", 0.0), borderType=cv2.BORDER_REFLECT_101)


def median_filter(img, p):
    k = _odd_kernel(p)
    if k < 3:
        return img.copy()
    return cv2.medianBlur(img, k)


# ------------------------------------------------------------ Sharpening
def laplacian(img, p):
    """g = f - c * Laplacian(f) (kernel Laplacian berpusat negatif)."""
    f = img.astype(np.float64)
    kernel = np.array([[0, 1, 0], [1, -4, 1], [0, 1, 0]], np.float64)
    if p.get("connectivity", "4") == "8":
        kernel = np.array([[1, 1, 1], [1, -8, 1], [1, 1, 1]], np.float64)
    lap = cv2.filter2D(f, cv2.CV_64F, kernel, borderType=cv2.BORDER_REFLECT_101)
    return _clip8(f - _f(p, "strength", 1.0) * lap)


def _mask(img, k):
    f = img.astype(np.float64)
    blur = cv2.GaussianBlur(f, (k, k), 0, borderType=cv2.BORDER_REFLECT_101)
    return f, f - blur


def high_boost(img, p):
    """g = f + k * mask, dengan k = boost (> 1)."""
    f, mask = _mask(img, _odd_kernel(p, 5))
    return _clip8(f + _f(p, "boost", 2.0) * mask)


def unsharp_masking(img, p):
    """g = f + amount * mask, amount umumnya <= 1."""
    f, mask = _mask(img, _odd_kernel(p, 5))
    return _clip8(f + _f(p, "amount", 1.0) * mask)


# ------------------------------------------------------------ Frequency domain
def _fft_shifted(img):
    return np.fft.fftshift(np.fft.fft2(img.astype(np.float64)))


def _dist_grid(shape):
    rows, cols = shape
    U, V = np.meshgrid(np.arange(cols) - cols / 2.0, np.arange(rows) - rows / 2.0)
    return np.sqrt(U ** 2 + V ** 2)


def _spectrum_image(F):
    return _norm8(np.log1p(np.abs(F)))


def _gauss_lp(D, d0):
    d0 = max(d0, 1e-6)
    return np.exp(-(D ** 2) / (2 * d0 ** 2))


def fft_spectrum(img, p):
    F = _fft_shifted(img)
    rec = np.real(np.fft.ifft2(np.fft.ifftshift(F)))
    return _clip8(rec), _spectrum_image(F)


def _freq_filter(img, build):
    F = _fft_shifted(img)
    G = F * build(_dist_grid(img.shape))
    out = np.real(np.fft.ifft2(np.fft.ifftshift(G)))
    return _clip8(out), _spectrum_image(G)


def lpf(img, p):
    d0 = _f(p, "d0", 30)
    return _freq_filter(img, lambda D: _gauss_lp(D, d0))


def hpf(img, p):
    d0 = _f(p, "d0", 30)
    return _freq_filter(img, lambda D: 1.0 - _gauss_lp(D, d0))


def _band(D, d0, d1):
    lo, hi = min(d0, d1), max(d0, d1)
    return _gauss_lp(D, hi) * (1.0 - _gauss_lp(D, lo))  # LPF(D1) * HPF(D0)


def bpf(img, p):
    d0, d1 = _f(p, "d0", 20), _f(p, "d1", 80)
    return _freq_filter(img, lambda D: _band(D, d0, d1))


def brf(img, p):
    d0, d1 = _f(p, "d0", 20), _f(p, "d1", 80)
    return _freq_filter(img, lambda D: 1.0 - _band(D, d0, d1))


PROCESSORS: Dict[str, Callable] = {
    "brightness_contrast": brightness_contrast,
    "negative": negative,
    "log_transform": log_transform,
    "gamma": gamma,
    "contrast_stretching": contrast_stretching,
    "histogram_equalization": histogram_equalization,
    "mean_filter": mean_filter,
    "gaussian_filter": gaussian_filter,
    "median_filter": median_filter,
    "laplacian": laplacian,
    "high_boost": high_boost,
    "unsharp_masking": unsharp_masking,
    "fft_spectrum": fft_spectrum,
    "lpf": lpf,
    "hpf": hpf,
    "bpf": bpf,
    "brf": brf,
}

FREQUENCY_METHODS = {"fft_spectrum", "lpf", "hpf", "bpf", "brf"}


def run_method(img: np.ndarray, method: str, params: dict) -> Tuple[np.ndarray, Optional[np.ndarray]]:
    """Mengembalikan (hasil_uint8, spektrum_uint8 atau None)."""
    if method not in PROCESSORS:
        raise ValueError(f"Metode tidak dikenal: {method}")
    out = PROCESSORS[method](img, params or {})
    if isinstance(out, tuple):
        return out
    return out, None
