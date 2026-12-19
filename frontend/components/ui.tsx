import type { ReactNode } from "react";

export function Card({
  title, step, children, className = "", right,
}: { title: string; step?: number; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={`card-avoid-break rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>
      <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-umb-800">
          {step !== undefined && (
            <span className="no-print flex h-5 w-5 items-center justify-center rounded-full bg-umb-700 text-[11px] font-medium text-white">{step}</span>
          )}
          {title}
        </h2>
        {right}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function ImagePreview({
  title, src, loading, empty = "Belum ada citra",
}: { title: string; src: string | null; loading?: boolean; empty?: string }) {
  return (
    <Card title={title}>
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-slate-100">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={title} className="h-full w-full object-contain" />
        ) : (
          <span className="px-4 text-center text-xs text-slate-400">{empty}</span>
        )}
        {loading && (
          <div className="no-print absolute inset-0 flex items-center justify-center bg-white/70 text-umb-700 backdrop-blur-[1px]">
            <Spinner className="h-7 w-7" />
          </div>
        )}
      </div>
    </Card>
  );
}
