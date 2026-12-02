"use client";
/** Gráfico do peso ao longo do tempo (uma linha, com a meta tracejada). Tocar mostra o valor do dia. */
import { useMemo, useRef, useState } from "react";
import { fmtDate, fmtKg, parseDate } from "@/lib/tratamento";

type Point = { date: string; value: number };

export function WeightChart({ points, goal, unit = "kg" }: { points: Point[]; goal?: number | null; unit?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 340;
  const H = 190;
  const pad = { l: 34, r: 14, t: 14, b: 26 };

  const g = useMemo(() => {
    const data = [...points].sort((a, b) => a.date.localeCompare(b.date));
    const xs = data.map((p) => parseDate(p.date).getTime());
    const vals = data.map((p) => p.value).concat(goal ? [goal] : []);
    let min = Math.min(...vals);
    let max = Math.max(...vals);
    const span = Math.max(2, max - min);
    min = Math.floor(min - span * 0.08);
    max = Math.ceil(max + span * 0.08);
    const x0 = xs[0];
    const x1 = xs.at(-1)! === x0 ? x0 + 86_400_000 : xs.at(-1)!;
    const sx = (t: number) => pad.l + ((t - x0) / (x1 - x0)) * (W - pad.l - pad.r);
    const sy = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
    const step = (max - min) / 3;
    const ticks = [0, 1, 2, 3].map((i) => Math.round(min + step * i));
    return { data, xs, sx, sy, ticks, x0, x1 };
  }, [points, goal, pad.l, pad.r, pad.t, pad.b]);

  if (points.length === 0) return null;
  const path = g.data.map((p, i) => `${i ? "L" : "M"}${g.sx(g.xs[i]).toFixed(1)},${g.sy(p.value).toFixed(1)}`).join(" ");
  const last = g.data.length - 1;
  const active = hover ?? null;

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    for (let i = 1; i < g.xs.length; i++) if (Math.abs(g.sx(g.xs[i]) - x) < Math.abs(g.sx(g.xs[best]) - x)) best = i;
    setHover(best);
  };

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-pan-y"
        role="img"
        aria-label={`Gráfico de peso: de ${fmtKg(g.data[0].value)} em ${fmtDate(g.data[0].date)} até ${fmtKg(g.data[last].value)} em ${fmtDate(g.data[last].date)}`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {g.ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={g.sy(t)} y2={g.sy(t)} stroke="var(--border)" strokeWidth="1" />
            <text x={pad.l - 6} y={g.sy(t) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">
              {t}
            </text>
          </g>
        ))}
        <text x={pad.l} y={H - 6} fontSize="10" fill="var(--muted)">
          {fmtDate(g.data[0].date)}
        </text>
        {last > 0 && (
          <text x={W - pad.r} y={H - 6} fontSize="10" fill="var(--muted)" textAnchor="end">
            {fmtDate(g.data[last].date)}
          </text>
        )}
        {goal != null && (
          <g>
            <line x1={pad.l} x2={W - pad.r} y1={g.sy(goal)} y2={g.sy(goal)} stroke="var(--lilac)" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={W - pad.r} y={g.sy(goal) - 5} textAnchor="end" fontSize="10" fontWeight="700" fill="var(--muted)">
              meta {goal.toLocaleString("pt-BR")} {unit}
            </text>
          </g>
        )}
        <path d={path} fill="none" stroke="var(--aqua-strong)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {g.data.length <= 40 &&
          g.data.map((p, i) => <circle key={p.date + i} cx={g.sx(g.xs[i])} cy={g.sy(p.value)} r="4" fill="var(--aqua-strong)" stroke="var(--surface)" strokeWidth="2" />)}
        {/* rótulo do último valor */}
        <text x={Math.min(g.sx(g.xs[last]), W - pad.r)} y={g.sy(g.data[last].value) - 10} textAnchor="end" fontSize="11" fontWeight="800" fill="var(--text)">
          {g.data[last].value.toLocaleString("pt-BR")} {unit}
        </text>
        {active != null && (
          <g>
            <line x1={g.sx(g.xs[active])} x2={g.sx(g.xs[active])} y1={pad.t} y2={H - pad.b} stroke="var(--muted)" strokeWidth="1" />
            <circle cx={g.sx(g.xs[active])} cy={g.sy(g.data[active].value)} r="6" fill="var(--aqua-strong)" stroke="var(--surface)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {active != null && (
        <div
          className="pointer-events-none absolute top-0 rounded-xl border border-line bg-surface px-3 py-1.5 text-sm shadow-soft"
          style={{ left: `clamp(0px, calc(${(g.sx(g.xs[active]) / W) * 100}% - 50px), calc(100% - 110px))` }}
        >
          <div className="text-xs text-muted">{fmtDate(g.data[active].date, { day: "numeric", month: "short", year: "numeric" })}</div>
          <div className="font-extrabold">
            {g.data[active].value.toLocaleString("pt-BR")} {unit}
          </div>
        </div>
      )}
    </div>
  );
}
