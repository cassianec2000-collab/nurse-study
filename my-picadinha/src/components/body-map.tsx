"use client";
/** Bonequinho para escolher (e alternar) o local da picadinha. Vista de frente: o lado esquerdo dela fica à direita da tela. */
import { LOCAIS, fmtDate } from "@/lib/tratamento";
import type { Injection, LocalAplicacao } from "@/lib/types";
import { cx } from "./ui";

const SPOTS: Record<LocalAplicacao, { x: number; y: number }> = {
  "braco-dir": { x: 47, y: 92 },
  "braco-esq": { x: 153, y: 92 },
  "barriga-dir": { x: 86, y: 128 },
  "barriga-esq": { x: 114, y: 128 },
  "coxa-dir": { x: 82, y: 192 },
  "coxa-esq": { x: 118, y: 192 },
};

export function BodyMap({
  value,
  onChange,
  suggested,
  history,
}: {
  value: LocalAplicacao;
  onChange: (v: LocalAplicacao) => void;
  suggested?: LocalAplicacao;
  history: Pick<Injection, "site" | "taken_at">[];
}) {
  const last = new Map<string, string>();
  for (const h of history) if ((last.get(h.site) ?? "") < h.taken_at) last.set(h.site, h.taken_at);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 260" className="h-64 w-auto" role="group" aria-label="Escolha o local da aplicação">
        {/* bonequinha */}
        <g fill="var(--lilac-soft)" stroke="var(--lilac)" strokeWidth="2.5" strokeLinejoin="round">
          <circle cx="100" cy="34" r="22" />
          <path d="M72 64 q28 -10 56 0 l8 70 q-36 10 -72 0 z" />
          <path d="M72 66 q-16 4 -26 20 l-12 52 q6 4 12 0 l14 -44" />
          <path d="M128 66 q16 4 26 20 l12 52 q-6 4 -12 0 l-14 -44" />
          <path d="M66 134 q34 12 68 0 l-4 92 q-10 4 -18 0 l-12 -72 l-12 72 q-8 4 -18 0 z" />
        </g>
        <circle cx="92" cy="32" r="2.2" fill="var(--text)" />
        <circle cx="108" cy="32" r="2.2" fill="var(--text)" />
        <path d="M94 41 q6 5 12 0" stroke="var(--text)" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="87" cy="39" r="3" fill="#f6a5c0" opacity="0.7" />
        <circle cx="113" cy="39" r="3" fill="#f6a5c0" opacity="0.7" />
        <circle cx="100" cy="118" r="1.8" fill="var(--lilac)" />
        {LOCAIS.map((l) => {
          const s = SPOTS[l.id];
          const active = value === l.id;
          return (
            <g key={l.id} onClick={() => onChange(l.id)} className="cursor-pointer" role="radio" aria-checked={active} aria-label={l.nome} tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onChange(l.id)}>
              <circle cx={s.x} cy={s.y} r="16" fill="transparent" />
              {suggested === l.id && !active && <circle cx={s.x} cy={s.y} r="12" fill="none" stroke="var(--aqua)" strokeWidth="2" strokeDasharray="3 3" />}
              <circle cx={s.x} cy={s.y} r={active ? 10 : 7} fill={active ? "var(--aqua)" : last.has(l.id) ? "var(--lilac)" : "var(--surface)"} stroke="var(--aqua-strong)" strokeWidth="2" />
              {active && <path d={`M${s.x - 4} ${s.y} l3 3 l5 -6`} stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 grid w-full grid-cols-2 gap-2">
        {LOCAIS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onChange(l.id)}
            className={cx("press rounded-2xl border px-3 py-2 text-left text-sm", value === l.id ? "border-aqua bg-aqua-soft font-bold" : "border-line bg-surface")}
          >
            <span className="block">{l.curto}{suggested === l.id ? " ✨" : ""}</span>
            <span className="block text-xs text-muted">{last.has(l.id) ? `última: ${fmtDate(last.get(l.id)!)}` : "ainda não usado"}</span>
          </button>
        ))}
      </div>
      {suggested && <p className="mt-2 text-center text-sm text-muted">✨ Sugestão para alternar: {LOCAIS.find((l) => l.id === suggested)?.nome.toLowerCase()}</p>}
    </div>
  );
}
