/** Utilitas ekspor: unduh PNG & gambar histogram via canvas. */

export function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function drawHist(ctx: CanvasRenderingContext2D, data: number[], x: number, y: number, w: number, h: number, title: string, color: string) {
  const max = Math.max(...data, 1);
  ctx.fillStyle = "#0f2f66";
  ctx.font = "600 18px sans-serif";
  ctx.fillText(title, x, y - 14);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = color;
  const bw = w / 256;
  data.forEach((v, i) => {
    const bh = (v / max) * (h - 4);
    ctx.fillRect(x + i * bw, y + h - bh, Math.max(bw, 1), bh);
  });
  ctx.fillStyle = "#64748b";
  ctx.font = "12px sans-serif";
  [0, 64, 128, 192, 255].forEach((t) => ctx.fillText(String(t), x + (t / 255) * w - (t === 255 ? 18 : 0), y + h + 16));
  ctx.fillText(`maks = ${max.toLocaleString("id-ID")}`, x + w - 110, y - 14);
}

export function histogramsToPng(orig: number[], result: number[] | null): string {
  const W = 1000, H = result ? 640 : 330;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  drawHist(ctx, orig, 50, 50, 900, 220, "Histogram Citra Asli", "#64748b");
  if (result) drawHist(ctx, result, 50, 360, 900, 220, "Histogram Citra Hasil", "#1e4fa3");
  return c.toDataURL("image/png");
}
