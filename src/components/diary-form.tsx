"use client";
/**
 * Diário de estágio: escrever e salvar o registro do dia.
 */
import { useActionState, useEffect, useRef } from "react";
import { addDiaryEntry } from "@/lib/actions";
import { FormMessage, SubmitButton } from "./form-bits";

const SECTORS = ["UBS", "Clínica médica", "Clínica cirúrgica", "Pronto-socorro", "UTI", "Maternidade", "Pediatria", "Saúde mental", "Centro cirúrgico", "Outro"];

export function DiaryForm() {
  const [state, action] = useActionState(addDiaryEntry, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <label className="block">
        <span className="text-sm font-medium">Setor de hoje</span>
        <select name="sector" defaultValue="Clínica médica" className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary">
          {SECTORS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-sm font-medium">O que você viveu hoje?</span>
        <textarea
          name="content"
          rows={4}
          required
          maxLength={5000}
          placeholder="O que você fez, aprendeu e quer melhorar? (Não escreva nomes nem dados que identifiquem pacientes.)"
          className="mt-1 w-full rounded-2xl border border-line bg-bg p-4 outline-none focus:border-primary"
        />
      </label>
      <FormMessage state={state} />
      <SubmitButton>Salvar registro</SubmitButton>
    </form>
  );
}
