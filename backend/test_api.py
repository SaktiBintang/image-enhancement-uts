"""Smoke test: jalankan `python test_api.py` di folder backend (venv aktif)."""
import cv2
import numpy as np
from fastapi.testclient import TestClient

from main import app

c = TestClient(app)
rng = np.random.default_rng(0)
img = (np.add.outer(np.arange(120), np.arange(160)) % 256).astype(np.uint8)
img = np.clip(img + rng.normal(0, 10, img.shape), 0, 255).astype(np.uint8)
png = cv2.imencode(".png", img)[1].tobytes()
files = lambda: {"file": ("t.png", png, "image/png")}

r = c.post("/api/analyze", files=files())
assert r.status_code == 200 and len(r.json()["histogram"]) == 256, r.text
print("analyze", r.json()["metadata"])

cases = [
    ("brightness_contrast", '{"brightness":20,"contrast":1.2}'), ("negative", "{}"), ("log_transform", "{}"),
    ("gamma", '{"gamma":0.5}'), ("contrast_stretching", "{}"), ("contrast_stretching", '{"mode":"percentile"}'),
    ("histogram_equalization", '{"eq_type":"global"}'),
    ("histogram_equalization", '{"eq_type":"clahe","clip_limit":2.0,"tile_size":8}'),
    ("mean_filter", '{"kernel_size":5}'), ("gaussian_filter", '{"kernel_size":5}'), ("median_filter", '{"kernel_size":5}'),
    ("laplacian", "{}"), ("high_boost", "{}"), ("unsharp_masking", "{}"),
    ("fft_spectrum", "{}"), ("lpf", '{"d0":30}'), ("hpf", '{"d0":30}'),
    ("bpf", '{"d0":20,"d1":60}'), ("brf", '{"d0":20,"d1":60}'),
]
for m, p in cases:
    r = c.post("/api/process", files=files(), data={"method": m, "params": p})
    assert r.status_code == 200, (m, r.text)
    j = r.json()
    freq = m in {"fft_spectrum", "lpf", "hpf", "bpf", "brf"}
    assert bool(j["spectrum_image"]) == freq, m
    print(f"{m:24s} {j['metrics']}")

assert c.post("/api/process", files=files(), data={"method": "x", "params": "{}"}).status_code == 400
assert c.post("/api/analyze", files={"file": ("a.txt", b"hi", "text/plain")}).status_code == 400
print("ALL OK")
