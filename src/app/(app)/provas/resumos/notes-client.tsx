"use client";
/** RESUMOS E MAPAS MENTAIS gerados a partir dos seus materiais. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { LoaderCircle, Network, NotebookPen, Save, Trash2 } from "lucide-react";
import { Card, ErrorNote, btn, cx } from "@/components/ui";
import { FormMessage } from "@/components/form-bits";
import { MindMapView, SummaryView, useGenerate, type MaterialOption, type MindMapData, type SummaryData } from "@/components/study/ai-tools";
import { deleteNote, saveNote, type ActionState } from "@/lib/actions";
import type { Note } from "@/lib/data";

type Result = { kind: "resumo"; data: SummaryData } | { kind: "mapa"; data: MindMapData };

export function NotesClient({ materials, notes }: { materials: MaterialOption[]; notes: Note[] }) {
  const [materialId, setMaterialId] = useState(materials[0]?.id ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState<ActionState>(null);
  const [list, setList] = useState(notes);
  const [open, setOpen] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const gen = useGenerate<SummaryData | MindMapData>();
  const material = materials.find((m) => m.id === materialId);

  async function generate(kind: "resumo" | "mapa") {
    setSaved(null);
    const data = await gen.run({ kind, materialId, discipline: material?.discipline });
    if (data) setResult({ kind, data } as Result);
  }

  return (
    <div className="space-y-5">
      <Card>
        {materials.length === 0 ? (
          <p className="text-muted">
            Envie um material na aba <Link href="/materiais" className="font-semibold text-primary-text underline">Materiais</Link> para gerar resumos e mapas mentais dele.
          </p>
        ) : (
          <>
            <label className="block">
              <span className="text-sm font-medium">Material</span>
              <select value={materialId} onChange={(e) => setMaterialId(e.target.value)} className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-3 outline-none focus:border-primary">
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} · {m.discipline}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => generate("resumo")} disabled={gen.loading} className={btn.primary}>
                {gen.loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <NotebookPen size={18} aria-hidden />} Gerar resumo
              </button>
              <button type="button" onClick={() => generate("mapa")} disabled={gen.loading} className={btn.soft}>
                {gen.loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Network size={18} aria-hidden />} Gerar mapa mental
              </button>
            </div>
          </>
        )}
        {gen.error && (
          <div className="mt-3">
            <ErrorNote title="Ops!">{gen.error}</ErrorNote>
          </div>
        )}
      </Card>

      {result && (
        <Card className="rise">
          {result.kind === "resumo" ? <SummaryView data={result.data} /> : <MindMapView data={result.data} />}
          <div className="mt-4 space-y-3">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const title = result.kind === "resumo" ? result.data.titulo : `Mapa: ${result.data.centro}`;
                  const r = await saveNote({ materialId, kind: result.kind, title, content: result.data });
                  setSaved(r);
                  if (r?.ok) setList((l) => [{ id: crypto.randomUUID(), kind: result.kind, title, content: result.data, created_at: new Date().toISOString() }, ...l]);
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
        <h2 className="mb-3 font-display text-xl font-semibold">Meus resumos e mapas</h2>
        {list.length === 0 ? (
          <p className="text-sm text-muted">Os que você salvar aparecem aqui.</p>
        ) : (
          <ul className="space-y-3">
            {list.map((n) => (
              <Card as="li" key={n.id} className="p-4">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setOpen(open === n.id ? null : n.id)} className="flex flex-1 items-center gap-3 text-left" aria-expanded={open === n.id}>
                    <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", n.kind === "resumo" ? "bg-primary-soft text-primary-text" : "bg-teal text-teal-strong")}>
                      {n.kind === "resumo" ? <NotebookPen size={20} aria-hidden /> : <Network size={20} aria-hidden />}
                    </span>
                    <span>
                      <span className="block font-semibold">{n.title}</span>
                      <span className="text-sm text-muted">{new Date(n.created_at).toLocaleDateString("pt-BR")}</span>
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
                  <div className="rise mt-4">{n.kind === "resumo" ? <SummaryView data={n.content as SummaryData} /> : <MindMapView data={n.content as MindMapData} />}</div>
                )}
              </Card>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
