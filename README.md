# Image Enhancement — UTS Pengolahan Citra

Aplikasi web full-stack peningkatan kualitas citra.
Universitas Mercu Buana · Fakultas Ilmu Komputer · Mata Kuliah Pengolahan Citra
Dosen: Misni Harjo Suwito, S.Kom., M.Kom., Dr. Cand.

- `backend/` — Python FastAPI (numpy, opencv-python-headless, scikit-image)
- `frontend/` — Next.js (App Router) + TypeScript + Tailwind CSS + Recharts

## Prasyarat
- Python 3.10+
- Node.js 20+ dan npm

## Menjalankan Backend (port 8000)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Dokumentasi API interaktif: http://localhost:8000/docs
Uji cepat semua metode: `python test_api.py` (butuh `pip install httpx`).

## Menjalankan Frontend (port 3000)

Buka terminal kedua (berdampingan dengan backend):

```powershell
cd frontend
npm install
npm run dev
```

Buka http://localhost:3000. Jika backend berjalan di alamat lain, buat `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Endpoint

| Endpoint | Input | Output |
|---|---|---|
| `POST /api/analyze` | `file` | metadata, citra asli (base64 PNG), histogram 256-bin |
| `POST /api/process` | `file`, `method`, `params` (JSON string) | citra asli, hasil, spektrum Fourier (domain frekuensi), histogram asli & hasil, metrik MSE ([0,1]) / PSNR / SSIM |

## Metode (`method`) dan parameter

| Kelompok | method | params |
|---|---|---|
| Point processing | `brightness_contrast` | `brightness`, `contrast` |
| | `negative` | — |
| | `log_transform` | `c` |
| | `gamma` | `gamma`, `c` |
| | `contrast_stretching` | `mode` (`minmax`/`percentile`), `low_percentile`, `high_percentile` |
| Histogram | `histogram_equalization` | `eq_type` (`global`/`clahe`), `clip_limit`, `tile_size` |
| Smoothing | `mean_filter`, `gaussian_filter`, `median_filter` | `kernel_size` (+ `sigma` untuk Gaussian) |
| Sharpening | `laplacian` | `strength`, `connectivity` (`4`/`8`) |
| | `high_boost` | `kernel_size`, `boost` |
| | `unsharp_masking` | `kernel_size`, `amount` |
| Domain frekuensi | `fft_spectrum` | — |
| | `lpf`, `hpf` | `d0` |
| | `bpf`, `brf` | `d0`, `d1` (Gaussian) |

## Catatan
- Citra selalu dibaca sebagai grayscale 8-bit; batas upload 20 MB.
- PSNR ditampilkan `∞` bila hasil identik dengan citra asli (mis. FFT tanpa filter).
- High-Pass Gaussian membuang komponen DC sehingga hasil tampak gelap; ini perilaku yang benar secara teori.
- **Buat Laporan (PDF)** memakai `window.print()` dengan CSS `@media print`; pilih "Save as PDF" pada dialog cetak.
