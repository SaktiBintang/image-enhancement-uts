"""Entrypoint Vercel Python Serverless Function.

Mengekspos aplikasi FastAPI dari backend/main.py. Folder backend ditambahkan ke
sys.path agar `from processors import ...` di main.py tetap berfungsi.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend"))

from main import app  # noqa: E402,F401  (Vercel mencari variabel `app`)
