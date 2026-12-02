"use client";
/** BANCO DE ERROS: refaça as questões que errou até acertar. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { Card, Pill, btn, cx } from "@/components/ui";
import { markReviewed } from "@/lib/actions";
import type { Attempt } from "@/lib/data";

function ErrorItem({ a, onDone }: { a: Attempt; onDone: () => void }) {
  const q = a.question as { enunciado?: string; alternativas?: string[]; correta?: number; explicacao?: string; resposta_esperada?: string };
  const [chosen, setChosen] = useState<number | null>(null);
  const [show, setShow] = useState(false);
  const [, start] = useTransition();
  const isChoice = Array.isArray(q.alternativas) && typeof q.correta === "number";
  const solved = chosen !== null && chosen === q.correta;

  return (
    <Card as="li" className="rise">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone="pink">{a.discipline || "Geral"}</Pill>
        <span className="text-sm text-muted">{new Date(a.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</span>
      </div>
      <p className="mt-3 whitespace-pre-line font-medium leading-relaxed">{q.enunciado}</p>
      {isChoice ? (
        <ul className="mt-3 space-y-2">
          {q.alternativas!.map((opt, i) => (
            <li key={i}>
              <button
                type="button"
                disabled={solved}
                onClick={() => setChosen(i)}
                className={cx(
                  "flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 py-2 text-left transition",
                  chosen === i && i === q.correta && "border-teal-strong bg-teal",
                  chosen === i && i !== q.correta && "border-pink-strong bg-pink",
                  chosen !== i && "border-line hover:bg-surface-2",
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold">
                  {chosen === i ? i === q.correta ? <Check size={14} /> : <X size={14} /> : "ABCDE"[i]}
                </span>
                {opt}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">Sua resposta: {a.answer}</p>
      )}
      {chosen !== null && !solved && <p className="mt-2 text-sm text-pink-strong">Ainda não. Tente outra alternativa!</p>}
      {(solved || show || !isChoice) && (
        <div className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm">
          {isChoice ? (
            <p>
              <strong>Resposta certa:</strong> {q.alternativas![q.correta!]}
            </p>
          ) : (
            <p>
              <strong>Resposta esperada:</strong> {q.resposta_esperada}
            </p>
          )}
          {q.explicacao && <p className="mt-1 text-muted">{q.explicacao}</p>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {isChoice && !solved && !show && (
          <button type="button" onClick={() => setShow(true)} className={btn.ghost}>
            Ver resposta
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            start(async () => void (await markReviewed(a.id)));
            onDone();
          }}
          className={btn.soft}
        >
          <Check size={18} aria-hidden /> Já aprendi
        </button>
      </div>
    </Card>
  );
}

export function ErrorsClient({ attempts }: { attempts: Attempt[] }) {
  const [list, setList] = useState(attempts);
  if (!list.length) {
    return (
      <Card className="py-10 text-center">
        <p className="font-display text-2xl font-semibold">Banco de erros vazio! 🎉</p>
        <p className="mt-2 text-muted">As questões que você errar aparecem aqui para você refazer.</p>
        <Link href="/provas/questoes" className={cx(btn.primary, "mt-4")}>
          <RotateCcw size={18} aria-hidden /> Fazer questões
        </Link>
      </Card>
    );
  }
  return (
    <ul className="space-y-4">
      {list.map((a) => (
        <ErrorItem key={a.id} a={a} onDone={() => setList((l) => l.filter((x) => x.id !== a.id))} />
      ))}
    </ul>
  );
}
