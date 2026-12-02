"use client";
/**
 * Peças compartilhadas das ferramentas com IA (questões, flashcards, resumos).
 */
import { useState } from "react";
import { AlertTriangle, Lightbulb } from "lucide-react";
import { cx } from "../ui";

export type Source = { type: "geral" | "material" | "disciplina"; value: string };
export type MaterialOption = { id: string; title: string; discipline: string };

/** Chama /api/gerar e cuida de "carregando" e "erro" */
export function useGenerate<T>() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(body: Record<string, unknown>): Promise<T | null> {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/gerar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({ error: "Sua sessão expirou. Entre de novo." }));
      if (!res.ok || data.error) throw new Error(data.error ?? "Algo deu errado.");
      return data.result as T;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo deu errado.");
      return null;
    } finally {
      setLoading(false);
    }
  }
  return { run, loading, error, setError };
}

export function sourceBody(source: Source, materials: MaterialOption[]) {
  if (source.type === "material") {
    const m = materials.find((x) => x.id === source.value);
    return { materialId: source.value, discipline: m?.discipline };
  }
  if (source.type === "disciplina") return { discipline: source.value };
  return {};
}

const selectClass = "mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-3 outline-none focus:border-primary";

/** Escolher de onde a IA tira o conteúdo */
export function SourcePicker({
  value,
  onChange,
  materials,
  disciplines,
  allowGeneral = true,
}: {
  value: Source;
  onChange: (s: Source) => void;
  materials: MaterialOption[];
  disciplines: string[];
  allowGeneral?: boolean;
}) {
  const fromMaterials = [...new Set(materials.map((m) => m.discipline))];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block">
        <span className="text-sm font-medium">Baseado em</span>
        <select
          value={value.type}
          onChange={(e) => {
            const type = e.target.value as Source["type"];
            onChange({ type, value: type === "material" ? (materials[0]?.id ?? "") : type === "disciplina" ? (disciplines[0] ?? "") : "" });
          }}
          className={selectClass}
        >
          {allowGeneral && <option value="geral">Conhecimento geral</option>}
          <option value="disciplina">Uma disciplina</option>
          <option value="material" disabled={!materials.length}>
            Um material meu {materials.length ? "" : "(envie em Materiais)"}
          </option>
        </select>
      </label>
      {value.type === "material" && (
        <label className="block">
          <span className="text-sm font-medium">Material</span>
          <select value={value.value} onChange={(e) => onChange({ type: "material", value: e.target.value })} className={selectClass}>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {value.type === "disciplina" && (
        <label className="block">
          <span className="text-sm font-medium">Disciplina</span>
          <select value={value.value} onChange={(e) => onChange({ type: "disciplina", value: e.target.value })} className={selectClass}>
            {disciplines.map((d) => (
              <option key={d}>
                {d}
                {fromMaterials.includes(d) ? " · com seus materiais" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

export type SummaryData = { titulo: string; topicos: { titulo: string; pontos: string[] }[]; pegadinhas: string[] };
export type MindMapData = { centro: string; ramos: { titulo: string; itens: string[] }[] };

export function SummaryView({ data }: { data: SummaryData }) {
  return (
    <article className="space-y-4">
      <h3 className="font-display text-2xl font-semibold">{data.titulo}</h3>
      {data.topicos.map((t) => (
        <section key={t.titulo} className="rounded-2xl bg-surface-2 p-4">
          <h4 className="font-semibold text-primary-text">{t.titulo}</h4>
          <ul className="mt-2 space-y-1">
            {t.pontos.map((p) => (
              <li key={p} className="flex gap-2">
                <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {data.pegadinhas.length > 0 && (
        <section className="rounded-2xl bg-amber p-4">
          <h4 className="flex items-center gap-2 font-semibold text-amber-strong">
            <AlertTriangle size={18} aria-hidden /> Pegadinhas de prova
          </h4>
          <ul className="mt-2 space-y-1">
            {data.pegadinhas.map((p) => (
              <li key={p} className="flex gap-2">
                <Lightbulb size={16} className="mt-1 shrink-0 text-amber-strong" aria-hidden /> {p}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

const BRANCH_COLORS = ["bg-primary-soft text-primary-text", "bg-pink text-pink-strong", "bg-teal text-teal-strong", "bg-amber text-amber-strong"];

/** Mapa mental: tema no centro e ramos coloridos ao redor */
export function MindMapView({ data }: { data: MindMapData }) {
  return (
    <figure aria-label={`Mapa mental: ${data.centro}`}>
      <div className="mx-auto w-fit rounded-full bg-gradient-to-br from-[#7a5bd6] to-[#e27fae] px-6 py-3 text-center font-display text-xl font-semibold text-white shadow-soft">
        {data.centro}
      </div>
      <div className="mx-auto h-6 w-0.5 bg-line" aria-hidden />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.ramos.map((r, i) => (
          <li key={r.titulo} className="relative rounded-2xl border border-line bg-surface p-4 shadow-soft">
            <p className={cx("inline-block rounded-full px-3 py-1 text-sm font-bold", BRANCH_COLORS[i % BRANCH_COLORS.length])}>{r.titulo}</p>
            <ul className="mt-2 space-y-1 border-l-2 border-line pl-3 text-sm">
              {r.itens.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </figure>
  );
}
