"use client";
/**
 * RESUMOS, MAPAS MENTAIS E ROTEIROS gerados pela IA.
 * Funciona com um TEMA escrito (ex.: "Insuficiência cardíaca"), com uma disciplina
 * ou com um material seu. Tudo pode ser salvo para estudar depois.
 */
import { useState, useTransition } from "react";
import { LoaderCircle, Network, NotebookPen, Route, Save, Trash2 } from "lucide-react";
import { Card, ErrorNote, btn, cx } from "@/components/ui";
import { FormMessage } from "@/components/form-bits";
import {
  GuideView,
  MindMapView,
  SourcePicker,
  SummaryView,
  sourceBody,
  useGenerate,
  type GuideData,
  type MaterialOption,
  type MindMapData,
  type Source,
  type SummaryData,
} from "@/components/study/ai-tools";
import { deleteNote, saveNote, type ActionState } from "@/lib/actions";
import type { Note } from "@/lib/data";

type Result = { kind: "resumo"; data: SummaryData } | { kind: "mapa"; data: MindMapData } | { kind: "roteiro"; data: GuideData };

function isGuide(content: unknown): content is GuideData {
  return typeof content === "object" && content !== null && (content as { tipo?: string }).tipo === "roteiro";
}

function NoteBody({ note }: { note: Note }) {
  if (isGuide(note.content)) return <GuideView data={note.content} />;
  return note.kind === "mapa" ? <MindMapView data={note.content as MindMapData} /> : <SummaryView data={note.content as SummaryData} />;
}

export function NotesClient({
  materials,
  disciplines,
  notes,
  initialTopic,
}: {
  materials: MaterialOption[];
  disciplines: string[];
  notes: Note[];
  initialTopic?: string;
}) {
  const [source, setSource] = useState<Source>({ type: "geral", value: "", topic: initialTopic ?? "" });
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState<ActionState>(null);
  const [list, setList] = useState(notes);
  const [open, setOpen] = useState<string | null>(null);
  const [running, setRunning] = useState<Result["kind"] | null>(null);
  const [pending, start] = useTransition();
  const gen = useGenerate<SummaryData | MindMapData | GuideData>();

  async function generate(kind: Result["kind"]) {
    setSaved(null);
    if (source.type === "geral" && !source.topic?.trim()) {
      gen.setError("Escreva o tema que você quer estudar (ex.: Insuficiência cardíaca).");
      return;
    }
    setRunning(kind);
    const data = await gen.run({ kind, ...sourceBody(source, materials) });
    setRunning(null);
    if (data) setResult({ kind, data } as Result);
  }

  function titleOf(r: Result) {
    if (r.kind === "resumo") return r.data.titulo;
    if (r.kind === "mapa") return `Mapa: ${r.data.centro}`;
    return r.data.titulo;
  }

  return (
    <div className="space-y-5">
      <Card>
        <SourcePicker value={source} onChange={setSource} materials={materials} disciplines={disciplines} />
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {(
            [
              { kind: "resumo", icon: NotebookPen, label: "Resumo inteligente", style: btn.primary },
              { kind: "mapa", icon: Network, label: "Mapa mental", style: btn.soft },
              { kind: "roteiro", icon: Route, label: "Roteiro para a prova", style: btn.soft },
            ] as const
          ).map((b) => (
            <button key={b.kind} type="button" onClick={() => generate(b.kind)} disabled={gen.loading} className={b.style}>
              {running === b.kind ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <b.icon size={18} aria-hidden />}
              {running === b.kind ? "Criando…" : b.label}
            </button>
          ))}
        </div>
        {gen.error && (
          <div className="mt-3">
            <ErrorNote title="Ops!">{gen.error}</ErrorNote>
          </div>
        )}
      </Card>

      {result && (
        <Card className="rise">
          {result.kind === "resumo" ? <SummaryView data={result.data} /> : result.kind === "mapa" ? <MindMapView data={result.data} /> : <GuideView data={result.data} />}
          <div className="mt-4 space-y-3">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const title = titleOf(result);
                  const r = await saveNote({
                    materialId: source.type === "material" ? source.value : null,
                    kind: result.kind === "mapa" ? "mapa" : "resumo",
                    title,
                    content: result.data,
                  });
                  setSaved(r);
                  if (r?.ok) {
                    setList((l) => [{ id: crypto.randomUUID(), kind: result.kind === "mapa" ? "mapa" : "resumo", title, content: result.data, created_at: new Date().toISOString() }, ...l]);
                  }
                })
              }
              className={btn.primary}
            >
              <Save size={18} aria-hidden /> Salvar
            </button>
            <FormMessage state={saved} />
          </div>
        </Card>
      )}

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Meus resumos, mapas e roteiros</h2>
        {list.length === 0 ? (
          <p className="text-sm text-muted">Os que você salvar aparecem aqui.</p>
        ) : (
          <ul className="space-y-3">
            {list.map((n) => {
              const guide = isGuide(n.content);
              return (
                <Card as="li" key={n.id} className="p-4">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setOpen(open === n.id ? null : n.id)} className="flex flex-1 items-center gap-3 text-left" aria-expanded={open === n.id}>
                      <span
                        className={cx(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          guide ? "bg-pink text-pink-strong" : n.kind === "resumo" ? "bg-primary-soft text-primary-text" : "bg-teal text-teal-strong",
                        )}
                      >
                        {guide ? <Route size={20} aria-hidden /> : n.kind === "resumo" ? <NotebookPen size={20} aria-hidden /> : <Network size={20} aria-hidden />}
                      </span>
                      <span>
                        <span className="block font-semibold">{n.title}</span>
                        <span className="text-sm text-muted">
                          {guide ? "Roteiro" : n.kind === "resumo" ? "Resumo" : "Mapa mental"} · {new Date(n.created_at).toLocaleDateString("pt-BR")}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm("Apagar este item?")) return;
                        setList((l) => l.filter((x) => x.id !== n.id));
                        start(async () => void (await deleteNote(n.id)));
                      }}
                      className="rounded-xl p-2 text-muted hover:bg-pink hover:text-pink-strong"
                      aria-label={`Apagar ${n.title}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  {open === n.id && (
                    <div className="rise mt-4">
                      <NoteBody note={n} />
                    </div>
                  )}
                </Card>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
