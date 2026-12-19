"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { HistogramChart } from "@/components/HistogramChart";
import { ParamControl, MethodInfo, Sidebar } from "@/components/Controls";
import { Card, ImagePreview, Spinner } from "@/components/ui";
import { analyzeImage, processImage, type AnalyzeResponse, type ProcessResponse } from "@/lib/api";
import { downloadDataUrl, histogramsToPng } from "@/lib/export";
import { ALL_METHODS, GROUPS, defaultParams, visibleParams } from "@/lib/methods";

type Values = Record<string, string | number>;

const outlineBtn =
  "w-full rounded-lg border border-umb-700 px-3 py-2 text-sm font-medium text-umb-700 hover:bg-umb-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-transparent";

export default function EnhancementApp() {
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [result, setResult] = useState<ProcessResponse | null>(null);
  const [methodId, setMethodId] = useState(ALL_METHODS[0].id);
  const [values, setValues] = useState<Record<string, Values>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [printedAt, setPrintedAt] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const method = ALL_METHODS.find((m) => m.id === methodId)!;
  const groupLabel = GROUPS.find((g) => g.methods.includes(method))!.label;
  const current: Values = values[methodId] ?? defaultParams(method);
  const shown = visibleParams(method, current);
  const resultMatches = result && result.method === method.api ? result : null;

  const loadFile = useCallback(async (f: File) => {
    setError(null);
    if (!f.type.startsWith("image/")) {
      setError("Format file tidak didukung. Unggah file citra (PNG, JPG, BMP, TIFF, dll.).");
      return;
    }
    setAnalyzing(true);
    setResult(null);
    try {
      const a = await analyzeImage(f);
      setFile(f);
      setAnalysis(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan tak dikenal.");
    } finally {
      setAnalyzing(false);
    }
  }, []);

  const selectMethod = (id: string) => {
    setMethodId(id);
    setResult(null);
    setError(null);
    setMenuOpen(false);
  };

  const setParam = (key: string, v: string | number) =>
    setValues((s) => ({ ...s, [methodId]: { ...(s[methodId] ?? defaultParams(method)), [key]: v } }));

  const run = async () => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const params: Record<string, unknown> = {};
      shown.forEach((p) => (params[p.key] = p.type === "select" ? Number(current[p.key]) : current[p.key]));
      setResult(await processImage(file, method.api, params));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan tak dikenal.");
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setValues((s) => ({ ...s, [methodId]: defaultParams(method) }));
    setResult(null);
    setError(null);
  };

  const clearImage = () => {
    setFile(null);
    setAnalysis(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const metrics = resultMatches?.metrics ?? null;
  const baseName = useMemo(() => (analysis?.metadata.filename ?? "citra").replace(/\.[^.]+$/, ""), [analysis]);
  const histOrig = analysis?.histogram ?? null;
  const histRes = resultMatches?.histogram_result ?? null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 lg:grid lg:grid-cols-[250px_minmax(0,1fr)_340px] lg:items-start">
      <div className="no-print flex items-center justify-between bg-umb-800 px-4 py-3 text-white lg:hidden">
        <span className="text-sm font-semibold">Image Enhancement</span>
        <button onClick={() => setMenuOpen((o) => !o)} className="rounded border border-white/30 px-3 py-1 text-xs" aria-expanded={menuOpen}>
          {menuOpen ? "Tutup" : "Metode"}
        </button>
      </div>

      <aside className={`no-print bg-umb-800 px-3 py-5 lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto ${menuOpen ? "block" : "hidden"}`}>
        <div className="mb-6 px-2">
          <p className="text-[11px] uppercase tracking-widest text-umb-200">Universitas Mercu Buana</p>
          <h1 className="mt-1 text-lg font-semibold leading-tight text-white">Image Enhancement</h1>
          <p className="text-xs text-umb-200">Pengolahan Citra · UTS</p>
        </div>
        <Sidebar selected={methodId} onSelect={selectMethod} />
      </aside>

      <main className="min-w-0 space-y-4 p-4 lg:p-6">
        <div className="print-only mb-2 border-b-2 border-umb-700 pb-3">
          <h1 className="text-xl font-bold text-umb-800">Laporan Peningkatan Kualitas Citra</h1>
          <p className="text-sm">Mata Kuliah Pengolahan Citra · Fakultas Ilmu Komputer, Universitas Mercu Buana</p>
          <p className="text-sm">Dosen: Misni Harjo Suwito, S.Kom., M.Kom., Dr. Cand.</p>
          <p className="mt-1 text-sm">
            Metode: <b>{method.label}</b> ({groupLabel})
            {shown.length > 0 && " · " + shown.map((p) => `${p.label} = ${current[p.key] ?? p.default}`).join(", ")} · Dicetak:{" "}
            {printedAt}
          </p>
        </div>

        {error && (
          <div role="alert" className="no-print flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-xs underline">Tutup</button>
          </div>
        )}

        <div className={`grid gap-4 md:grid-cols-2 ${method.frequency ? "2xl:grid-cols-4" : "xl:grid-cols-3"}`}>
          <Card title="Input Citra" step={1} className="md:col-span-2 xl:col-span-1 2xl:col-span-1">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) loadFile(f);
              }}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
              role="button"
              tabIndex={0}
              className={`no-print flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-3 py-6 text-center transition-colors ${
                dragging ? "border-umb-600 bg-umb-50" : "border-slate-300 hover:border-umb-500 hover:bg-slate-50"
              }`}
            >
              {analyzing ? (
                <Spinner className="h-6 w-6 text-umb-700" />
              ) : (
                <svg className="h-7 w-7 text-umb-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M12 16V4m0 0L8 8m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              <p className="mt-2 text-sm font-medium text-slate-700">{analyzing ? "Menganalisis…" : "Seret & lepas citra di sini"}</p>
              <p className="text-xs text-slate-500">atau klik untuk memilih file</p>
              <input
                ref={inputRef} type="file" accept="image/*" hidden
                onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }}
              />
            </div>

            {analysis ? (
              <dl className="mt-4 space-y-1.5 text-xs">
                {[
                  ["Nama File", analysis.metadata.filename],
                  ["Dimensi", `${analysis.metadata.dimensions.width} × ${analysis.metadata.dimensions.height} px`],
                  ["Tipe", analysis.metadata.type],
                  ["Ukuran", `${analysis.metadata.size_kb} KB`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="truncate font-medium text-slate-800" title={v}>{v}</dd>
                  </div>
                ))}
                <button onClick={clearImage} className="no-print pt-1 text-umb-700 underline">Hapus citra</button>
              </dl>
            ) : (
              <p className="mt-3 text-xs text-slate-500">Citra dibaca sebagai grayscale 8-bit.</p>
            )}
          </Card>

          <ImagePreview title="Citra Asli (Sebelum)" src={analysis?.original_image ?? null} empty="Unggah citra untuk memulai" />
          <ImagePreview
            title="Citra Hasil (Sesudah)" src={resultMatches?.result_image ?? null} loading={processing}
            empty={analysis ? "Klik “Jalankan Pemrosesan”" : "Belum ada hasil"}
          />
          {method.frequency && (
            <div className="md:col-span-2 2xl:col-span-1">
              <ImagePreview
                title="Spektrum Fourier" src={resultMatches?.spectrum_image ?? null} loading={processing}
                empty="Spektrum magnitude (log) muncul setelah pemrosesan"
              />
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Histogram Citra Asli"><HistogramChart data={histOrig} color="#64748b" label="asli" /></Card>
          <Card title="Histogram Citra Hasil"><HistogramChart data={histRes} color="#1e4fa3" label="hasil" /></Card>
        </div>
      </main>

      <aside className="space-y-4 p-4 pt-0 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto lg:p-6 lg:pl-0">
        <Card title="Metode & Parameter" step={2} className="no-print">
          <MethodInfo method={method} />
          {shown.length > 0 ? (
            <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
              {shown.map((p) => (
                <ParamControl key={p.key} def={p} value={current[p.key] ?? p.default} onChange={(v) => setParam(p.key, v)} />
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs italic text-slate-400">Metode ini tidak memiliki parameter.</p>
          )}
        </Card>

        <Card title="Proses" step={3} className="no-print">
          <div className="flex gap-2">
            <button
              onClick={run} disabled={!file || processing || analyzing}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-umb-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-umb-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {processing && <Spinner />}
              {processing ? "Memproses…" : "Jalankan Pemrosesan"}
            </button>
            <button onClick={reset} disabled={processing} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50">
              Reset
            </button>
          </div>
          {!file && <p className="mt-2 text-xs text-slate-500">Unggah citra terlebih dahulu.</p>}
        </Card>

        <Card title="Evaluasi Kualitas Citra" step={4}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2 pr-2 font-medium">Citra</th>
                  <th className="pb-2 pr-2 font-medium">MSE</th>
                  <th className="pb-2 pr-2 font-medium">PSNR (dB) ↑</th>
                  <th className="pb-2 font-medium">SSIM ↑</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                <tr className="border-b border-slate-100">
                  <td className="py-2 pr-2 font-sans text-slate-700">Asli (Referensi)</td>
                  <td className="pr-2">{analysis ? "0.0000" : "—"}</td>
                  <td className="pr-2">{analysis ? "∞" : "—"}</td>
                  <td>{analysis ? "1.0000" : "—"}</td>
                </tr>
                <tr className="bg-umb-50 text-umb-800">
                  <td className="py-2 pl-1 pr-2 font-sans font-medium">{method.label}</td>
                  <td className="pr-2">{metrics ? metrics.mse.toFixed(4) : "—"}</td>
                  <td className="pr-2">{metrics ? (metrics.psnr === null ? "∞" : metrics.psnr.toFixed(2)) : "—"}</td>
                  <td>{metrics ? metrics.ssim.toFixed(4) : "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            MSE dihitung pada skala ternormalisasi [0,1]. PSNR & SSIM dihitung terhadap citra asli (grayscale).
          </p>
        </Card>

        <Card title="Hasil & Ekspor" step={5} className="no-print">
          <div className="space-y-2">
            <button
              disabled={!resultMatches} className={outlineBtn}
              onClick={() => resultMatches && downloadDataUrl(resultMatches.result_image, `${baseName}_${method.id}.png`)}
            >
              Simpan Citra Hasil (PNG)
            </button>
            <button
              disabled={!histOrig} className={outlineBtn}
              onClick={() => histOrig && downloadDataUrl(histogramsToPng(histOrig, histRes), `${baseName}_histogram.png`)}
            >
              Simpan Histogram
            </button>
            <button
              disabled={!resultMatches} onClick={() => {
                setPrintedAt(new Date().toLocaleString("id-ID"));
                setTimeout(() => window.print(), 100);
              }}
              className="w-full rounded-lg bg-umb-700 px-3 py-2 text-sm font-medium text-white hover:bg-umb-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Buat Laporan (PDF)
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Laporan: pilih “Simpan sebagai PDF” pada dialog cetak.</p>
        </Card>
      </aside>
    </div>
  );
}
