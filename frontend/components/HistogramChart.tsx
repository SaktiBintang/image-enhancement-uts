"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function HistogramChart({ data, color, label }: { data: number[] | null; color: string; label: string }) {
  if (!data) {
    return <div className="flex h-44 items-center justify-center text-sm text-slate-400">Belum ada data</div>;
  }
  const rows = data.map((count, i) => ({ i, count }));
  const gid = `g-${label.replace(/\W/g, "")}`;
  return (
    <div className="h-44 w-full" role="img" aria-label={`Histogram ${label}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.5} />
              <stop offset="100%" stopColor={color} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="i" type="number" domain={[0, 255]} ticks={[0, 64, 128, 192, 255]} tick={{ fontSize: 11, fill: "#64748b" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748b" }} width={52} />
          <Tooltip
            formatter={(v) => [Number(v).toLocaleString("id-ID"), "Piksel"]}
            labelFormatter={(l) => `Intensitas ${l}`}
            contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }}
          />
          <Area type="monotone" dataKey="count" stroke={color} strokeWidth={1.5} fill={`url(#${gid})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
