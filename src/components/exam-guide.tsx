"use client";
/** Botão "Roteiro desta prova": a IA monta o guia do que estudar, que pode ser salvo. */
import { useState, useTransition } from "react";
import { LoaderCircle, Route, Save } from "lucide-react";
import { ErrorNote, btn, cx } from "./ui";
import { FormMessage } from "./form-bits";
import { GuideView, useGenerate, type GuideData } from "./study/ai-tools";
import { saveNote, type ActionState } from "@/lib/actions";

export function ExamGuide({ examId, title }: { examId: string; title: string }) {
  const gen = useGenerate<GuideData>();
  const [guide, setGuide] = useState<GuideData | null>(null);
  const [saved, setSaved] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-5">
      <button type="button" onClick={async () => setGuide(await gen.run({ kind: "roteiro", examId }))} disabled={gen.loading} className={cx(btn.soft, "w-full sm:w-auto")}>
        {gen.loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Route size={18} aria-hidden />}
        {gen.loading ? "Montando o roteiro…" : guide ? "Gerar outro roteiro" : "Roteiro de estudo desta prova"}
      </button>
      {gen.error && (
        <div className="mt-3">
          <ErrorNote title="Ops!">{gen.error}</ErrorNote>
        </div>
      )}
      {guide && (
        <div className="rise mt-4 space-y-3">
          <GuideView data={guide} />
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => setSaved(await saveNote({ materialId: null, kind: "resumo", title: guide.titulo || `Roteiro: ${title}`, content: guide })))}
            className={btn.primary}
          >
            <Save size={18} aria-hidden /> Salvar roteiro
          </button>
          <FormMessage state={saved} />
        </div>
      )}
    </div>
  );
}
