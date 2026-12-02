"use client";
/**
 * Peças compartilhadas das ferramentas com IA (questões, flashcards, resumos).
 */
import { useState } from "react";
import { AlertTriangle, Lightbulb } from "lucide-react";
import { cx } from "../ui";

export type Source = { type: "geral" | "material" | "disciplina"; value: string; topic?: string };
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
  const topic = source.topic?.trim() || undefined;
  if (source.type === "material") {
    const m = materials.find((x) => x.id === source.value);
    return { materialId: source.value, discipline: m?.discipline, topic };
  }
  if (source.type === "disciplina") return { discipline: source.value, topic };
  return { topic };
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
            onChange({ type, value: type === "material" ? (materials[0]?.id ?? "") : type === "disciplina" ? (disciplines[0] ?? "") : "", topic: value.topic });
          }}
          className={selectClass}
        >
          {allowGeneral && <option value="geral">Só o tema que eu escrever</option>}
          <option value="disciplina">Uma disciplina</option>
          <option value="material" disabled={!materials.length}>
            Um material meu {materials.length ? "" : "(envie em Materiais)"}
          </option>
        </select>
      </label>
      {value.type === "material" && (
        <label className="block">
          <span className="text-sm font-medium">Material</span>
          <select value={value.value} onChange={(e) => onChange({ ...value, type: "material", value: e.target.value })} className={selectClass}>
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
          <select value={value.value} onChange={(e) => onChange({ ...value, type: "disciplina", value: e.target.value })} className={selectClass}>
            {disciplines.map((d) => (
              <option key={d}>
                {d}
                {fromMaterials.includes(d) ? " · com seus materiais" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block sm:col-span-2">
        <span className="text-sm font-medium">Tema {value.type === "geral" ? "" : "(opcional)"}</span>
        <input
          value={value.topic ?? ""}
          maxLength={120}
          onChange={(e) => onChange({ ...value, topic: e.target.value })}
          placeholder="Ex.: Insuficiência cardíaca, insulinoterapia, pré-natal…"
          className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary"
        />
      </label>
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

export type GuideData = {
  tipo: "roteiro";
  titulo: string;
  visao_geral: string;
  topicos: { titulo: string; prioridade: "alta" | "media" | "baixa"; o_que_saber: string[]; perguntas: string[] }[];
  dicas: string[];
};

const PRIORITY = {
  alta: { label: "Prioridade alta", className: "bg-pink text-pink-strong" },
  media: { label: "Prioridade média", className: "bg-amber text-amber-strong" },
  baixa: { label: "Prioridade baixa", className: "bg-teal text-teal-strong" },
};

/** Roteiro da prova: tópicos por prioridade, o que saber e perguntas para se testar */
export function GuideView({ data }: { data: GuideData }) {
  return (
    <article className="space-y-4">
      <div>
        <h3 className="font-display text-2xl font-semibold">{data.titulo}</h3>
        {data.visao_geral && <p className="mt-1 text-muted">{data.visao_geral}</p>}
      </div>
      <ol className="space-y-3">
        {data.topicos.map((t, i) => (
          <li key={t.titulo} className="rounded-2xl border border-line bg-surface-2 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">{i + 1}</span>
              <h4 className="flex-1 font-semibold">{t.titulo}</h4>
              <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-bold", PRIORITY[t.prioridade].className)}>{PRIORITY[t.prioridade].label}</span>
            </div>
            <ul className="mt-2 space-y-1">
              {t.o_que_saber.map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
            {t.perguntas.length > 0 && (
              <div className="mt-3 rounded-xl bg-surface p-3 text-sm">
                <p className="font-semibold text-primary-text">Teste-se:</p>
                <ul className="mt-1 space-y-1">
                  {t.perguntas.map((q) => (
                    <li key={q}>❓ {q}</li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ol>
      {data.dicas.length > 0 && (
        <section className="rounded-2xl bg-teal p-4">
          <h4 className="font-semibold text-teal-strong">Dicas para a prova</h4>
          <ul className="mt-2 space-y-1">
            {data.dicas.map((d) => (
              <li key={d}>✓ {d}</li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
