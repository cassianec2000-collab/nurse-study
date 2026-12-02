"use client";
/** Lista de tarefas do cronograma, com caixinha para marcar como feita. */
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { toggleTask } from "@/lib/actions";
import { cx } from "./ui";
import type { ExamTask } from "@/lib/data";

function dayLabel(date: string, today: string) {
  if (date === today) return "Hoje";
  const d = new Date(date + "T12:00:00");
  const diff = Math.round((d.getTime() - new Date(today + "T12:00:00").getTime()) / 86_400_000);
  if (diff === 1) return "Amanhã";
  if (diff < 0) return "Atrasada";
  return d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" });
}

export function PlanTasks({ tasks, today, limit }: { tasks: ExamTask[]; today: string; limit?: number }) {
  const [state, setState] = useState(() => Object.fromEntries(tasks.map((t) => [t.id, t.done])));
  const [, start] = useTransition();
  const shown = limit ? tasks.slice(0, limit) : tasks;
  if (!shown.length) return <p className="text-sm text-muted">Nenhuma tarefa por enquanto.</p>;
  return (
    <ul className="space-y-2">
      {shown.map((t) => {
        const done = state[t.id];
        return (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => {
                setState((s) => ({ ...s, [t.id]: !done }));
                start(async () => void (await toggleTask(t.id, !done)));
              }}
              aria-pressed={done}
              className="flex min-h-12 w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-left transition hover:bg-primary-soft/50"
            >
              <span className={cx("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2", done ? "border-teal-strong bg-teal-strong text-white" : "border-line")} aria-hidden>
                {done && <Check size={14} />}
              </span>
              <span className={cx("flex-1", done && "text-muted line-through")}>{t.title}</span>
              <span className={cx("shrink-0 text-sm", t.task_date < today && !done ? "font-semibold text-pink-strong" : "text-muted")}>
                {dayLabel(t.task_date, today)} · {t.minutes}min
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
