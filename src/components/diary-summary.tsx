"use client";
/** Resumo da semana do diário de estágio, feito pela IA. */
import { LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { ErrorNote, btn } from "./ui";
import { useGenerate } from "./study/ai-tools";

type Summary = { resumo: string; aprendizados: string[]; melhorar: string[] };

export function DiarySummary() {
  const gen = useGenerate<Summary>();
  const [data, setData] = useState<Summary | null>(null);
  return (
    <div>
      <button type="button" onClick={async () => setData(await gen.run({ kind: "diario" }))} disabled={gen.loading} className={btn.soft}>
        {gen.loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Sparkles size={18} aria-hidden />}
        {gen.loading ? "Resumindo sua semana…" : "Resumo da minha semana"}
      </button>
      {gen.error && (
        <div className="mt-3">
          <ErrorNote title="Ops!">{gen.error}</ErrorNote>
        </div>
      )}
      {data && (
        <div className="rise mt-4 space-y-3 rounded-2xl bg-surface-2 p-4">
          <p>{data.resumo}</p>
          {data.aprendizados.length > 0 && (
            <div>
              <p className="font-semibold text-teal-strong">O que você aprendeu</p>
              <ul className="mt-1 space-y-1 text-sm">
                {data.aprendizados.map((a) => (
                  <li key={a}>✓ {a}</li>
                ))}
              </ul>
            </div>
          )}
          {data.melhorar.length > 0 && (
            <div>
              <p className="font-semibold text-pink-strong">Para a próxima semana</p>
              <ul className="mt-1 space-y-1 text-sm">
                {data.melhorar.map((a) => (
                  <li key={a}>→ {a}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
