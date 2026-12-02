"use client";
/** Editar título/disciplina/tema e apagar um material */
import { useActionState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteMaterial, updateMaterial } from "@/lib/actions";
import { DISCIPLINES } from "@/lib/sample-data";
import { Field, FormMessage, SubmitButton, inputClass } from "./form-bits";
import { btn } from "./ui";

export function MaterialEditForm({ id, title, discipline, topic }: { id: string; title: string; discipline: string; topic: string }) {
  const [state, action] = useActionState(updateMaterial, null);
  const [pending, start] = useTransition();
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Field label="Título">
        <input name="title" required maxLength={120} defaultValue={title} className={inputClass} />
      </Field>
      <label className="block">
        <span className="text-sm font-medium">Disciplina</span>
        <select name="discipline" defaultValue={discipline} className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-surface px-4 outline-none focus:border-primary">
          {DISCIPLINES.map((d) => (
            <option key={d.slug} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <Field label="Tema">
        <input name="topic" maxLength={80} defaultValue={topic} className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton>Salvar</SubmitButton>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm("Apagar este material? O arquivo e o texto lido serão removidos.")) start(async () => void (await deleteMaterial(id)));
          }}
          className={btn.ghost + " text-pink-strong"}
        >
          <Trash2 size={18} aria-hidden /> {pending ? "Apagando…" : "Apagar"}
        </button>
      </div>
    </form>
  );
}
