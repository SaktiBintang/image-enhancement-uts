// Prioritas: NEXT_PUBLIC_API_URL (jika diset) > produksi/Vercel: "" (path relatif /api/...) > dev lokal: backend FastAPI.
export const API_URL: string =
  process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:8000");

export interface Metadata {
  filename: string;
  dimensions: { width: number; height: number };
  type: string;
  size_kb: number;
}

export interface AnalyzeResponse {
  metadata: Metadata;
  original_image: string;
  histogram: number[];
}

export interface Metrics {
  mse: number;
  psnr: number | null;
  ssim: number;
}

export interface ProcessResponse {
  method: string;
  original_image: string;
  result_image: string;
  spectrum_image: string | null;
  histogram_original: number[];
  histogram_result: number[];
  metrics: Metrics;
}

async function request<T>(path: string, body: FormData): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method: "POST", body });
  } catch {
    throw new Error(`Tidak dapat terhubung ke backend (${API_URL || "/api"}). Pastikan server API berjalan.`);
  }
  if (!res.ok) {
    let detail = `Permintaan gagal (${res.status})`;
    try {
      const j = await res.json();
      if (j?.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {
      /* abaikan */
    }
    throw new Error(detail);
  }
  return res.json();
}

export function analyzeImage(file: File) {
  const fd = new FormData();
  fd.append("file", file);
  return request<AnalyzeResponse>("/api/analyze", fd);
}

export function processImage(file: File, method: string, params: Record<string, unknown>) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("method", method);
  fd.append("params", JSON.stringify(params));
  return request<ProcessResponse>("/api/process", fd);
}
