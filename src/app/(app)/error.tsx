"use client";
/** Tela mostrada quando algo dá errado dentro de uma aba */
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { btn } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <LogoMark size={64} />
      <h1 className="font-display text-2xl font-semibold">Ops, algo deu errado</h1>
      <p className="max-w-sm text-muted">Não foi culpa sua. Confira sua internet e tente de novo. Se continuar, avise a administradora do app.</p>
      <button type="button" onClick={reset} className={btn.primary}>
        <RotateCcw size={18} aria-hidden /> Tentar de novo
      </button>
    </div>
  );
}
