"use client";
/**
 * BOAS-VINDAS: aparece no Início para quem acabou de criar a conta.
 * Pergunta como quer ser chamada, o semestre e a meta diária.
 */
import { useActionState, useState } from "react";
import { Sparkles } from "lucide-react";
import { updateProfile } from "@/lib/actions";
import { FormMessage, SubmitButton, inputClass } from "./form-bits";
import { LogoMark } from "./logo";
import { cx } from "./ui";

const GOALS = [
  { min: 30, label: "30 min", hint: "leve" },
  { min: 60, label: "1 hora", hint: "equilibrada" },
  { min: 120, label: "2 horas", hint: "intensa" },
];

export function WelcomeForm({ name, semester }: { name: string; semester: number | null }) {
  const [state, action] = useActionState(updateProfile, null);
  const [goal, setGoal] = useState(60);
  return (
    <section className="rise mb-6 overflow-hidden rounded-[2rem] border border-line bg-surface shadow-soft">
      <div className="flex items-center gap-4 bg-gradient-to-br from-[#7a5bd6] via-[#9b7cf0] to-[#e9a3c6] p-6 text-white">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/95">
          <LogoMark size={44} />
        </span>
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium text-white/90">
            <Sparkles size={16} aria-hidden /> Bem-vinda ao Nurse Study!
          </p>
          <h2 className="font-display text-2xl font-semibold">Vamos nos conhecer?</h2>
        </div>
      </div>
      <form action={action} className="grid gap-4 p-6 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="font-medium">Como você quer ser chamada?</span>
          <span className="mt-1 flex items-center rounded-2xl border border-line bg-bg px-4 focus-within:border-primary">
            <input name="full_name" required maxLength={80} defaultValue={name} placeholder="Seu nome ou apelido" autoComplete="given-name" className={inputClass} />
          </span>
        </label>
        <label className="block">
          <span className="font-medium">Em qual semestre você está?</span>
          <select name="semester" required defaultValue={semester ?? ""} className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary">
            <option value="" disabled>
              Escolha…
            </option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}º semestre
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="font-medium">Meta de estudo por dia</legend>
          <input type="hidden" name="daily_goal_minutes" value={goal} />
          <div className="mt-1 grid grid-cols-3 gap-2">
            {GOALS.map((g) => (
              <button
                key={g.min}
                type="button"
                aria-pressed={goal === g.min}
                onClick={() => setGoal(g.min)}
                className={cx(
                  "min-h-12 rounded-2xl border text-sm font-semibold transition",
                  goal === g.min ? "border-primary bg-primary-soft text-primary-text" : "border-line hover:bg-surface-2",
                )}
              >
                {g.label}
                <span className="block text-xs font-normal text-muted">{g.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="space-y-3 sm:col-span-2">
          <FormMessage state={state} />
          <SubmitButton pendingText="Salvando…" className="w-full sm:w-auto">
            Começar a estudar 💜
          </SubmitButton>
          <p className="text-sm text-muted">Você pode mudar isso quando quiser em Minha conta.</p>
        </div>
      </form>
    </section>
  );
}
