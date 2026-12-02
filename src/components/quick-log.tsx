"use client";
/**
 * Botões "+15 min / +30 min / +1 h" para registrar tempo de estudo feito fora do app.
 */
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { logStudy, type ActionState } from "@/lib/actions";
import { FormMessage } from "./form-bits";

export function QuickLog() {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  return (
    <div>
      <p className="text-sm font-medium text-muted">Estudou fora do app? Registre:</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[15, 30, 60].map((m) => (
          <button
            key={m}
            type="button"
            disabled={pending}
            onClick={() => start(async () => setState(await logStudy(m, "manual")))}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-primary-soft px-3 text-sm font-semibold text-primary-text transition active:scale-95 disabled:opacity-50"
          >
            <Plus size={16} aria-hidden /> {m === 60 ? "1 h" : `${m} min`}
          </button>
        ))}
      </div>
      <div className="mt-3 empty:hidden">{state && <FormMessage state={state} />}</div>
    </div>
  );
}
