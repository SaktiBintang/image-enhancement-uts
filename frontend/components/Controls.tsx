"use client";

import { GROUPS, type MethodDef, type ParamDef } from "@/lib/methods";

export function Sidebar({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <nav aria-label="Metode pengolahan" className="space-y-5">
      {GROUPS.map((g) => (
        <div key={g.id}>
          <h3 className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-umb-200">{g.label}</h3>
          <ul className="space-y-0.5">
            {g.methods.map((m) => {
              const active = m.id === selected;
              return (
                <li key={m.id}>
                  <button
                    onClick={() => onSelect(m.id)}
                    aria-current={active ? "page" : undefined}
                    className={`w-full rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                      active ? "bg-white text-umb-800 font-medium" : "text-umb-100 hover:bg-white/10"
                    }`}
                  >
                    {m.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function ParamControl({
  def, value, onChange,
}: { def: ParamDef; value: string | number; onChange: (v: string | number) => void }) {
  const id = `p-${def.key}`;
  if (def.type === "slider") {
    return (
      <div>
        <div className="mb-1 flex items-center justify-between text-xs">
          <label htmlFor={id} className="font-medium text-slate-700">{def.label}</label>
          <span className="rounded bg-umb-50 px-1.5 py-0.5 font-mono text-umb-800">{value}{def.unit ?? ""}</span>
        </div>
        <input
          id={id} type="range" min={def.min} max={def.max} step={def.step} value={Number(value)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full accent-umb-700"
        />
        <div className="flex justify-between text-[10px] text-slate-400"><span>{def.min}</span><span>{def.max}</span></div>
      </div>
    );
  }
  if (def.type === "toggle") {
    return (
      <div>
        <span className="mb-1 block text-xs font-medium text-slate-700">{def.label}</span>
        <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label={def.label}>
          {def.options.map((o) => (
            <button
              key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value}
              className={`rounded-md px-2 py-1 text-xs transition-colors ${
                value === o.value ? "bg-white font-medium text-umb-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-700">{def.label}</label>
      <select
        id={id} value={String(value)} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700 focus:border-umb-600 focus:outline-none focus:ring-1 focus:ring-umb-600"
      >
        {def.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export function MethodInfo({ method }: { method: MethodDef }) {
  return (
    <div>
      <p className="text-sm font-semibold text-slate-800">{method.label}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{method.description}</p>
    </div>
  );
}
