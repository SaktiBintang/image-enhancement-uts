export type ParamDef =
  | { key: string; label: string; type: "slider"; min: number; max: number; step: number; default: number; unit?: string }
  | { key: string; label: string; type: "toggle"; options: { value: string; label: string }[]; default: string }
  | { key: string; label: string; type: "select"; options: { value: string; label: string }[]; default: string };

export interface MethodDef {
  id: string; // id UI
  api: string; // nama metode di backend
  label: string;
  description: string;
  formula?: string;
  params: ParamDef[];
  frequency?: boolean;
  fixed?: Record<string, unknown>; // parameter tetap (mis. eq_type)
}

export interface MethodGroup {
  id: string;
  label: string;
  methods: MethodDef[];
}

const kernel = (def = 3, max = 15): ParamDef => ({
  key: "kernel_size", label: "Kernel Size", type: "slider", min: 3, max, step: 2, default: def,
});

export const GROUPS: MethodGroup[] = [
  {
    id: "intensity",
    label: "Penyesuaian Intensitas",
    methods: [
      {
        id: "brightness_contrast", api: "brightness_contrast", label: "Brightness & Contrast",
        description: "Transformasi linier g = α·f + β. α (kontras) mengatur gain, β (brightness) menggeser intensitas.",
        params: [
          { key: "brightness", label: "Brightness (β)", type: "slider", min: -100, max: 100, step: 1, default: 0 },
          { key: "contrast", label: "Contrast (α)", type: "slider", min: 0.1, max: 3, step: 0.1, default: 1 },
        ],
      },
      { id: "negative", api: "negative", label: "Image Negative", description: "Membalik intensitas: g = 255 − f. Berguna untuk memperjelas detail terang pada area gelap.", params: [] },
      {
        id: "log_transform", api: "log_transform", label: "Log Transformation",
        description: "g = c·log(1+f). Memperluas piksel gelap dan menekan piksel terang.",
        params: [{ key: "c", label: "Konstanta c", type: "slider", min: 0.1, max: 2, step: 0.1, default: 1 }],
      },
      {
        id: "gamma", api: "gamma", label: "Gamma Correction",
        description: "g = c·f^γ. γ < 1 mencerahkan, γ > 1 menggelapkan citra.",
        params: [
          { key: "gamma", label: "Gamma (γ)", type: "slider", min: 0.1, max: 5, step: 0.1, default: 1 },
          { key: "c", label: "Konstanta c", type: "slider", min: 0.1, max: 2, step: 0.1, default: 1 },
        ],
      },
    ],
  },
  {
    id: "stretch",
    label: "Contrast Stretching",
    methods: [
      {
        id: "contrast_stretching", api: "contrast_stretching", label: "Contrast Stretching",
        description: "Meregangkan rentang intensitas [r₁, r₂] ke seluruh rentang [0, 255] secara linier.",
        params: [
          {
            key: "mode", label: "Mode", type: "toggle", default: "minmax",
            options: [{ value: "minmax", label: "Min–Max" }, { value: "percentile", label: "Persentil" }],
          },
          { key: "low_percentile", label: "Persentil Bawah", type: "slider", min: 0, max: 20, step: 0.5, default: 2, unit: "%" },
          { key: "high_percentile", label: "Persentil Atas", type: "slider", min: 80, max: 100, step: 0.5, default: 98, unit: "%" },
        ],
      },
    ],
  },
  {
    id: "equalization",
    label: "Histogram Equalization",
    methods: [
      {
        id: "histogram_equalization", api: "histogram_equalization", label: "HE Global / CLAHE",
        description: "HE Global meratakan distribusi histogram seluruh citra. CLAHE bekerja per-tile dengan pembatasan kontras (clip limit) sehingga noise tidak berlebihan.",
        params: [
          {
            key: "eq_type", label: "Tipe", type: "toggle", default: "global",
            options: [{ value: "global", label: "Global" }, { value: "clahe", label: "CLAHE" }],
          },
          { key: "clip_limit", label: "Clip Limit", type: "slider", min: 1, max: 10, step: 0.5, default: 2 },
          {
            key: "tile_size", label: "Tile Size", type: "select", default: "8",
            options: [4, 8, 16, 32].map((n) => ({ value: String(n), label: `${n}×${n}` })),
          },
        ],
      },
    ],
  },
  {
    id: "smoothing",
    label: "Filtering Smoothing",
    methods: [
      { id: "mean_filter", api: "mean_filter", label: "Mean Filter", description: "Rata-rata piksel dalam jendela kernel. Mereduksi noise namun mengaburkan tepi.", params: [kernel()] },
      {
        id: "gaussian_filter", api: "gaussian_filter", label: "Gaussian Filter",
        description: "Rata-rata berbobot Gaussian; lebih halus dan menjaga tepi lebih baik daripada mean filter.",
        params: [kernel(), { key: "sigma", label: "Sigma (0 = otomatis)", type: "slider", min: 0, max: 10, step: 0.5, default: 0 }],
      },
      { id: "median_filter", api: "median_filter", label: "Median Filter", description: "Mengganti piksel dengan median jendela. Sangat efektif untuk noise salt-and-pepper.", params: [kernel()] },
    ],
  },
  {
    id: "sharpening",
    label: "Filtering Sharpening",
    methods: [
      {
        id: "laplacian", api: "laplacian", label: "Laplacian Filter",
        description: "Penajaman dengan turunan kedua: g = f − c·∇²f.",
        params: [
          { key: "strength", label: "Strength (c)", type: "slider", min: 0.1, max: 3, step: 0.1, default: 1 },
          { key: "connectivity", label: "Konektivitas", type: "toggle", default: "4", options: [{ value: "4", label: "4-tetangga" }, { value: "8", label: "8-tetangga" }] },
        ],
      },
      {
        id: "high_boost", api: "high_boost", label: "High-Boost Filtering",
        description: "g = f + k·(f − blur(f)) dengan k > 1; menonjolkan detail frekuensi tinggi sambil mempertahankan citra asli.",
        params: [kernel(5, 21), { key: "boost", label: "Boost (k)", type: "slider", min: 1, max: 5, step: 0.1, default: 2 }],
      },
      {
        id: "unsharp_masking", api: "unsharp_masking", label: "Unsharp Masking",
        description: "g = f + a·(f − blur(f)). Mask diperoleh dari selisih citra dengan versi yang di-blur.",
        params: [kernel(5, 21), { key: "amount", label: "Amount (a)", type: "slider", min: 0.1, max: 3, step: 0.1, default: 1 }],
      },
    ],
  },
  {
    id: "frequency",
    label: "Domain Frekuensi FFT",
    methods: [
      { id: "fft_spectrum", api: "fft_spectrum", frequency: true, label: "FFT & Spektrum", description: "Transformasi Fourier 2D; menampilkan spektrum magnitude (skala log, terpusat).", params: [] },
      { id: "lpf", api: "lpf", frequency: true, label: "Gaussian Low-Pass", description: "Meloloskan frekuensi rendah di bawah D₀; menghaluskan citra.", params: [d("d0", "Cutoff D₀", 30)] },
      { id: "hpf", api: "hpf", frequency: true, label: "Gaussian High-Pass", description: "Meloloskan frekuensi tinggi di atas D₀; menonjolkan tepi dan detail.", params: [d("d0", "Cutoff D₀", 30)] },
      { id: "bpf", api: "bpf", frequency: true, label: "Band-Pass", description: "Meloloskan frekuensi pada pita antara D₀ dan D₁.", params: [d("d0", "Radius dalam D₀", 20), d("d1", "Radius luar D₁", 80)] },
      { id: "brf", api: "brf", frequency: true, label: "Band-Reject", description: "Menahan frekuensi pada pita antara D₀ dan D₁.", params: [d("d0", "Radius dalam D₀", 20), d("d1", "Radius luar D₁", 80)] },
    ],
  },
];

function d(key: string, label: string, def: number): ParamDef {
  return { key, label, type: "slider", min: 1, max: 200, step: 1, default: def };
}

export const ALL_METHODS: MethodDef[] = GROUPS.flatMap((g) => g.methods);

export function defaultParams(m: MethodDef): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  m.params.forEach((p) => (out[p.key] = p.default));
  return out;
}

/** Parameter relevan yang tampil sesuai kondisi (mis. CLAHE-only). */
export function visibleParams(m: MethodDef, values: Record<string, string | number>): ParamDef[] {
  return m.params.filter((p) => {
    if (m.id === "histogram_equalization" && (p.key === "clip_limit" || p.key === "tile_size")) return values.eq_type === "clahe";
    if (m.id === "contrast_stretching" && (p.key === "low_percentile" || p.key === "high_percentile")) return values.mode === "percentile";
    return true;
  });
}
