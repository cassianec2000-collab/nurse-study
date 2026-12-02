"use client";
/**
 * Formulários da página Minha conta.
 */
import { useActionState } from "react";
import { deleteMyAccount, updateProfile } from "@/lib/actions";
import { updatePassword } from "@/app/entrar/actions";
import { Field, FormMessage, SubmitButton, inputClass } from "./form-bits";
import type { Viewer } from "@/lib/data";

export function ProfileForm({ viewer }: { viewer: Pick<Viewer, "name" | "semester" | "dailyGoalMinutes" | "email"> }) {
  const [state, action] = useActionState(updateProfile, null);
  return (
    <form action={action} className="space-y-4">
      <Field label="Como quer ser chamada?">
        <input name="full_name" required maxLength={80} defaultValue={viewer.name} className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-sm font-medium">Semestre</span>
          <select name="semester" defaultValue={viewer.semester ?? ""} className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-surface px-4 outline-none focus:border-primary">
            <option value="">—</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}º semestre
              </option>
            ))}
          </select>
        </label>
        <Field label="Meta diária" hint="Em minutos (5 a 600)">
          <input name="daily_goal_minutes" type="number" min={5} max={600} required defaultValue={viewer.dailyGoalMinutes} className={inputClass} />
        </Field>
      </div>
      <p className="text-sm text-muted">E-mail: {viewer.email}</p>
      <FormMessage state={state} />
      <SubmitButton>Salvar perfil</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(updatePassword, null);
  return (
    <form action={action} className="space-y-4">
      <Field label="Nova senha" hint="Pelo menos 8 caracteres.">
        <input name="password" type="password" minLength={8} required autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="Repita a nova senha">
        <input name="confirm" type="password" minLength={8} required autoComplete="new-password" className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton>Salvar nova senha</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteMyAccount, null);
  return (
    <form action={action} className="space-y-3">
      <Field label="Para confirmar, digite APAGAR">
        <input name="confirm" autoComplete="off" className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton variant="ghost" pendingText="Apagando…" className="border-pink-strong/40 text-pink-strong hover:bg-pink">
        Apagar minha conta para sempre
      </SubmitButton>
    </form>
  );
}
