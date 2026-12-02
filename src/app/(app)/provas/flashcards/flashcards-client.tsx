"use client";
/**
 * FLASHCARDS com repetição espaçada.
 * - Revisão de hoje: vira o cartão e diz "Errei / Difícil / Fácil"; o app calcula quando ele volta.
 * - Gerar com IA a partir de um material ou disciplina, ou criar o seu.
 */
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { LoaderCircle, Plus, Sparkles } from "lucide-react";
import { Card, ErrorNote, btn, cx } from "@/components/ui";
import { Field, FormMessage, SubmitButton, inputClass } from "@/components/form-bits";
import { SourcePicker, sourceBody, useGenerate, type MaterialOption, type Source } from "@/components/study/ai-tools";
import { addFlashcards, createFlashcard, reviewFlashcard, type ActionState } from "@/lib/actions";
import { nextLabel, type Grade } from "@/lib/srs";
import type { FlashcardRow } from "@/lib/data";

const GRADES: { id: Grade; label: string; className: string }[] = [
  { id: "errei", label: "Errei", className: "bg-pink text-pink-strong" },
  { id: "dificil", label: "Difícil", className: "bg-amber text-amber-strong" },
  { id: "facil", label: "Fácil", className: "bg-teal text-teal-strong" },
];

function ReviewDeck({ initial }: { initial: FlashcardRow[] }) {
  const [queue, setQueue] = useState(initial);
  const [flipped, setFlipped] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const [, start] = useTransition();
  const card = queue[0];

  function answer(grade: Grade) {
    if (!card) return;
    start(async () => void (await reviewFlashcard(card.id, grade)));
    setFlipped(false);
    setDoneCount((n) => n + 1);
    // "Errei" volta para o fim da fila de hoje
    setQueue((q) => (grade === "errei" ? [...q.slice(1), { ...q[0], repetitions: 0, interval_days: 0 }] : q.slice(1)));
  }

  if (!card) {
    return (
      <Card className="py-10 text-center">
        <p className="font-display text-2xl font-semibold">{doneCount ? "Revisão de hoje concluída! 🎉" : "Nenhum cartão para hoje 💜"}</p>
        <p className="mt-2 text-muted">{doneCount ? `Você revisou ${doneCount} cartões. Volte amanhã.` : "Gere cartões com a IA ou crie os seus abaixo."}</p>
      </Card>
    );
  }

  return (
    <div>
      <p className="mb-2 text-sm text-muted">
        {queue.length} {queue.length === 1 ? "cartão" : "cartões"} para hoje · {doneCount} revisados
      </p>
      <button type="button" onClick={() => setFlipped((f) => !f)} className="flip block h-60 w-full text-left" aria-label={flipped ? "Ver pergunta" : "Ver resposta"}>
        <div className={cx("flip-inner relative h-full w-full", flipped && "is-flipped")}>
          <div className="flip-face absolute inset-0 flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#7a5bd6] to-[#9b7cf0] p-6 text-white shadow-soft">
            <span className="text-sm font-medium text-white/80">{card.discipline || "Pergunta"} · toque para virar</span>
            <span className="font-display text-2xl font-semibold leading-snug">{card.front}</span>
            <span />
          </div>
          <div className="flip-face flip-back absolute inset-0 flex flex-col justify-between overflow-auto rounded-3xl border border-line bg-surface p-6 shadow-soft">
            <span className="text-sm font-medium text-muted">Resposta</span>
            <span className="text-lg font-medium leading-relaxed" aria-hidden={!flipped}>
              {card.back}
            </span>
            <span />
          </div>
        </div>
      </button>
      <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Como foi?">
        {GRADES.map((g) => (
          <button key={g.id} type="button" onClick={() => answer(g.id)} disabled={!flipped} className={cx("min-h-14 rounded-2xl font-semibold transition active:scale-95 disabled:opacity-50", g.className)}>
            {g.label}
            <span className="block text-xs font-medium opacity-80">{nextLabel(card, g.id)}</span>
          </button>
        ))}
      </div>
      {!flipped && <p className="mt-2 text-center text-xs text-muted">Vire o cartão antes de responder.</p>}
    </div>
  );
}

function Generator({ materials, disciplines }: { materials: MaterialOption[]; disciplines: string[] }) {
  const [source, setSource] = useState<Source>({ type: materials.length ? "material" : "disciplina", value: materials[0]?.id ?? disciplines[0] ?? "" });
  const [cards, setCards] = useState<{ frente: string; verso: string }[]>([]);
  const [saved, setSaved] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const gen = useGenerate<{ frente: string; verso: string }[]>();
  const discipline = source.type === "material" ? (materials.find((m) => m.id === source.value)?.discipline ?? "") : source.value;

  return (
    <Card>
      <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">
        <Sparkles size={20} className="text-primary-text" aria-hidden /> Gerar cartões com IA
      </h2>
      <SourcePicker value={source} onChange={setSource} materials={materials} disciplines={disciplines} allowGeneral={false} />
      <button
        type="button"
        disabled={gen.loading}
        onClick={async () => {
          setSaved(null);
          const r = await gen.run({ kind: "flashcards", ...sourceBody(source, materials) });
          if (r) setCards(r);
        }}
        className={cx(btn.soft, "mt-4")}
      >
        {gen.loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Sparkles size={18} aria-hidden />}
        {gen.loading ? "Criando cartões…" : "Gerar 8 cartões"}
      </button>
      {gen.error && (
        <div className="mt-3">
          <ErrorNote title="Ops!">{gen.error}</ErrorNote>
        </div>
      )}
      {cards.length > 0 && (
        <div className="rise mt-4">
          <ul className="space-y-2">
            {cards.map((c, i) => (
              <li key={i} className="flex items-start gap-3 rounded-2xl bg-surface-2 p-3 text-sm">
                <input
                  type="checkbox"
                  defaultChecked
                  aria-label={`Incluir: ${c.frente}`}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                  onChange={(e) => (e.currentTarget.dataset.off = e.currentTarget.checked ? "" : "1")}
                  data-idx={i}
                />
                <span>
                  <strong className="block">{c.frente}</strong>
                  <span className="text-muted">{c.verso}</span>
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={pending}
            onClick={(e) => {
              const boxes = e.currentTarget.parentElement?.querySelectorAll<HTMLInputElement>("input[data-idx]") ?? [];
              const chosen = [...boxes].filter((b) => b.checked).map((b) => cards[Number(b.dataset.idx)]);
              start(async () => {
                const r = await addFlashcards(chosen, discipline);
                setSaved(r);
                if (r?.ok) setCards([]);
              });
            }}
            className={cx(btn.primary, "mt-3")}
          >
            <Plus size={18} aria-hidden /> Adicionar à minha revisão
          </button>
        </div>
      )}
      {saved && (
        <div className="mt-3">
          <FormMessage state={saved} />
        </div>
      )}
    </Card>
  );
}

function ManualForm({ disciplines }: { disciplines: string[] }) {
  const [state, action] = useActionState(createFlashcard, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <Card>
      <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">
        <Plus size={20} className="text-primary-text" aria-hidden /> Criar meu cartão
      </h2>
      <form ref={ref} action={action} className="space-y-3">
        <Field label="Frente (pergunta)">
          <input name="front" required maxLength={500} placeholder="Ex.: Valor normal de glicemia em jejum?" className={inputClass} />
        </Field>
        <Field label="Verso (resposta)">
          <input name="back" required maxLength={1000} placeholder="Ex.: 70 a 99 mg/dL" className={inputClass} />
        </Field>
        <label className="block">
          <span className="text-sm font-medium">Disciplina</span>
          <select name="discipline" className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-surface px-3 outline-none focus:border-primary">
            {disciplines.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <FormMessage state={state} />
        <SubmitButton>Salvar cartão</SubmitButton>
      </form>
    </Card>
  );
}

export function FlashcardsClient({ due, materials, disciplines }: { due: FlashcardRow[]; materials: MaterialOption[]; disciplines: string[] }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <div>
        <ReviewDeck initial={due} />
      </div>
      <div className="space-y-5">
        <Generator materials={materials} disciplines={disciplines} />
        <ManualForm disciplines={disciplines} />
      </div>
    </div>
  );
}
