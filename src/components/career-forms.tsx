"use client";
/** Metas de carreira (salvas na conta) e check-in de bem-estar. */
import { useActionState, useState, useTransition } from "react";
import { Mountain, Sprout, TreeDeciduous } from "lucide-react";
import { saveCareerGoal, wellbeingCheckin, type ActionState } from "@/lib/actions";
import { FormMessage, SubmitButton } from "./form-bits";
import { Card, IconBadge, btn, cx } from "./ui";
import type { CareerGoal } from "@/lib/data";

const LOOK = {
  1: { icon: Sprout, tone: "teal", label: "1 ano", placeholder: "Ex.: Passar no estágio da UTI com nota alta" },
  5: { icon: TreeDeciduous, tone: "primary", label: "5 anos", placeholder: "Ex.: Concluir a residência em Terapia Intensiva" },
  10: { icon: Mountain, tone: "pink", label: "10 anos", placeholder: "Ex.: Coordenar uma equipe e dar aulas" },
} as const;

function GoalCard({ g }: { g: CareerGoal }) {
  const [state, action] = useActionState(saveCareerGoal, null);
  const [progress, setProgress] = useState(g.progress);
  const look = LOOK[g.horizon];
  return (
    <Card as="li">
      <form action={action} className="space-y-3">
        <input type="hidden" name="horizon" value={g.horizon} />
        <div className="flex items-center gap-3">
          <IconBadge icon={look.icon} tone={look.tone} />
          <p className="font-display text-xl font-semibold">{look.label}</p>
        </div>
        <label className="block">
          <span className="sr-only">Minha meta para {look.label}</span>
          <textarea
            name="goal"
            rows={3}
            maxLength={300}
            defaultValue={g.goal}
            placeholder={look.placeholder}
            className="w-full rounded-2xl border border-line bg-bg p-3 outline-none focus:border-primary"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-sm">
            <span className="font-medium">Quanto já caminhei</span>
            <span className="tabular-nums text-muted">{progress}%</span>
          </span>
          <input
            name="progress"
            type="range"
            min={0}
            max={100}
            step={5}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="mt-1 w-full accent-[var(--primary)]"
          />
        </label>
        <FormMessage state={state} />
        <SubmitButton variant="soft">Salvar meta</SubmitButton>
      </form>
    </Card>
  );
}

export function CareerGoals({ goals }: { goals: CareerGoal[] }) {
  return (
    <ol className="grid gap-4 lg:grid-cols-3">
      {goals.map((g) => (
        <GoalCard key={g.horizon} g={g} />
      ))}
    </ol>
  );
}

const MOODS = [
  { v: 4, label: "😌 Tranquila", tip: "Que bom! Aproveite a energia para adiantar o cronograma." },
  { v: 3, label: "🙂 Bem", tip: "Ótimo! Lembre de beber água e fazer pausas a cada Pomodoro." },
  { v: 2, label: "😐 Cansada", tip: "Seu corpo está pedindo descanso. Hoje, prefira revisões curtas e durma cedo." },
  { v: 1, label: "😟 Sobrecarregada", tip: "Você não precisa dar conta de tudo hoje. Converse com alguém de confiança, e se precisar, o CVV atende 24h no 188." },
];

export function WellbeingCheckin() {
  const [chosen, setChosen] = useState<number | null>(null);
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const mood = MOODS.find((m) => m.v === chosen);
  return (
    <div>
      <div className="mt-3 flex flex-wrap gap-2">
        {MOODS.map((m) => (
          <button
            key={m.v}
            type="button"
            disabled={pending}
            aria-pressed={chosen === m.v}
            onClick={() => {
              setChosen(m.v);
              start(async () => setState(await wellbeingCheckin(m.v)));
            }}
            className={cx(btn.ghost, chosen === m.v && "border-primary bg-primary-soft text-primary-text")}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mood && <p className="rise mt-3 rounded-2xl bg-surface p-3 text-sm">{mood.tip}</p>}
      {state && !state.ok && (
        <div className="mt-2">
          <FormMessage state={state} />
        </div>
      )}
    </div>
  );
}
