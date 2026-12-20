"""API Peningkatan Kualitas Citra - UTS Pengolahan Citra, Universitas Mercu Buana."""
import base64
import json
import os

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from skimage.metrics import peak_signal_noise_ratio, structural_similarity

from processors import FREQUENCY_METHODS, run_method

app = FastAPI(title="Image Enhancement API")

# ALLOWED_ORIGINS: daftar origin dipisah koma, mis. "https://app.vercel.app,http://localhost:3000".
# Bila tidak diset, semua origin diizinkan (["*"]).
_origins = [o.strip().rstrip("/") for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins or ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_BYTES = 20 * 1024 * 1024


def _png_b64(img: np.ndarray) -> str:
    ok, buf = cv2.imencode(".png", img)
    if not ok:
        raise HTTPException(500, "Gagal meng-encode PNG")
    return "data:image/png;base64," + base64.b64encode(buf.tobytes()).decode()


def _hist(img: np.ndarray):
    return np.bincount(img.ravel(), minlength=256).astype(int).tolist()


async def _read(file: UploadFile):
    data = await file.read()
    if not data:
        raise HTTPException(400, "File kosong")
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Ukuran file melebihi 20 MB")
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise HTTPException(400, "File bukan citra yang valid")
    return img, data


def _type_of(file: UploadFile, name: str) -> str:
    if file.content_type and file.content_type.startswith("image/"):
        return file.content_type.split("/")[1].upper()
    return (name.rsplit(".", 1)[-1] if "." in name else "unknown").upper()


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)):
    img, data = await _read(file)
    h, w = img.shape
    name = file.filename or "image"
    return {
        "metadata": {
            "filename": name,
            "dimensions": {"width": w, "height": h},
            "type": _type_of(file, name),
            "size_kb": round(len(data) / 1024, 2),
        },
        "original_image": _png_b64(img),
        "histogram": _hist(img),
    }


@app.post("/api/process")
async def process(file: UploadFile = File(...), method: str = Form(...), params: str = Form("{}")):
    try:
        p = json.loads(params or "{}")
        if not isinstance(p, dict):
            raise ValueError
    except ValueError:
        raise HTTPException(400, "params harus berupa JSON object")
    img, _ = await _read(file)
    try:
        result, spectrum = run_method(img, method, p)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(500, f"Gagal memproses citra: {e}")

    a = img.astype(np.float64) / 255.0
    b = result.astype(np.float64) / 255.0
    mse = float(np.mean((a - b) ** 2))
    psnr = float(peak_signal_noise_ratio(img, result, data_range=255))
    win = min(7, min(img.shape) // 2 * 2 - 1)
    ssim = float(structural_similarity(img, result, data_range=255, win_size=win)) if win >= 3 else 1.0
    if not np.isfinite(psnr):
        psnr = None  # citra identik (PSNR tak hingga)

    return {
        "method": method,
        "original_image": _png_b64(img),
        "result_image": _png_b64(result),
        "spectrum_image": _png_b64(spectrum) if (spectrum is not None and method in FREQUENCY_METHODS) else None,
        "histogram_original": _hist(img),
        "histogram_result": _hist(result),
        "metrics": {"mse": mse, "psnr": psnr, "ssim": ssim},
    }
