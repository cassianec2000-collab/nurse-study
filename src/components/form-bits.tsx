"use client";
/**
 * Pedacinhos de formulário: botão que mostra "Salvando…" e a mensagem de resultado.
 */
import { useFormStatus } from "react-dom";
import { startTransition, useActionState, type FormEvent } from "react";
import { CircleCheck, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { btn, cx, ErrorNote } from "./ui";
import type { ActionState } from "@/lib/actions";

export function SubmitButton({
  children,
  pendingText = "Salvando…",
  className,
  variant = "primary",
  busy,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  variant?: "primary" | "soft" | "ghost";
  /** Use quando o formulário é enviado por useKeepFormAction */
  busy?: boolean;
}) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={cx(btn[variant], className)}>
      {pending ? (
        <>
          <LoaderCircle size={18} className="animate-spin" aria-hidden /> {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state) return null;
  if (!state.ok) return <ErrorNote title="Ops!">{state.message}</ErrorNote>;
  return (
    <p role="status" className="flex items-start gap-2 rounded-2xl bg-teal px-4 py-3 text-sm font-medium text-teal-strong">
      <CircleCheck size={18} className="mt-0.5 shrink-0" aria-hidden /> {state.message}
    </p>
  );
}

/** Campo de texto com rótulo e ícone */
export function Field({ label, icon, children, hint }: { label: string; icon?: ReactNode; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <span className="mt-1 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 focus-within:border-primary">
        {icon}
        {children}
      </span>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass = "min-h-12 w-full min-w-0 bg-transparent outline-none placeholder:text-muted/70";

/**
 * Igual ao useActionState, mas NÃO apaga o que a pessoa digitou quando dá erro.
 * (Por padrão, o React limpa o formulário depois de enviar.)
 */
export function useKeepFormAction(action: (prev: ActionState, form: FormData) => Promise<ActionState>) {
  const [state, dispatch, pending] = useActionState(action, null);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => dispatch(data));
  };
  return [state, onSubmit, pending] as const;
}
