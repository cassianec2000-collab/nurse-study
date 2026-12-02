"use client";
/**
 * Formulário "Nova prova" e lista das provas cadastradas.
 */
import { useActionState, useRef, useTransition, useEffect } from "react";
import { CalendarDays, RefreshCw, Trash2 } from "lucide-react";
import { addExam, deleteExam, rebuildPlan } from "@/lib/actions";
import { Field, FormMessage, SubmitButton, inputClass } from "./form-bits";
import { DISCIPLINES } from "@/lib/sample-data";
import type { Exam } from "@/lib/data";

export function ExamForm({ minDate }: { minDate: string }) {
  const [state, action] = useActionState(addExam, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Nome da prova">
          <input name="title" required maxLength={120} placeholder="Ex.: P2 – Antimicrobianos" className={inputClass} />
        </Field>
      </div>
      <label className="block">
        <span className="text-sm font-medium">Disciplina</span>
        <select name="discipline" required defaultValue="" className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-surface px-4 outline-none focus:border-primary">
          <option value="" disabled>
            Escolha…
          </option>
          {DISCIPLINES.map((d) => (
            <option key={d.slug} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <Field label="Data" icon={<CalendarDays size={18} className="text-muted" aria-hidden />}>
        <input name="exam_date" type="date" required min={minDate} className={inputClass} />
      </Field>
      <div className="space-y-3 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton className="w-full sm:w-auto">Salvar prova</SubmitButton>
      </div>
    </form>
  );
}

export function ExamList({ exams }: { exams: Exam[] }) {
  const [pending, start] = useTransition();
  if (exams.length === 0) return <p className="text-sm text-muted">Nenhuma prova cadastrada ainda.</p>;
  return (
    <ul className="space-y-2">
      {exams.map((e) => (
        <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3">
          <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-pink text-pink-strong">
            <span className="font-display text-lg font-semibold leading-none">{e.inDays}</span>
            <span className="text-[0.6rem] font-bold uppercase">{e.inDays === 1 ? "dia" : "dias"}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{e.title}</span>
            <span className="block text-sm text-muted">
              {e.discipline} · {new Date(e.exam_date + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
            </span>
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => void (await rebuildPlan(e.id)))}
            className="rounded-xl p-2 text-muted hover:bg-primary-soft hover:text-primary-text"
            aria-label={`Refazer o cronograma de ${e.title}`}
            title="Refazer cronograma com meus materiais"
          >
            <RefreshCw size={18} className={pending ? "animate-spin" : ""} />
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (confirm(`Remover a prova “${e.title}”?`)) start(async () => void (await deleteExam(e.id)));
            }}
            className="rounded-xl p-2 text-muted hover:bg-pink hover:text-pink-strong"
            aria-label={`Remover ${e.title}`}
          >
            <Trash2 size={18} />
          </button>
        </li>
      ))}
    </ul>
  );
}
