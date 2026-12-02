import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { btn } from "@/components/ui";

/** Página "não encontrada" (endereço errado ou material apagado) */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <LogoMark size={72} />
      <h1 className="font-display text-3xl font-semibold">Página não encontrada</h1>
      <p className="max-w-sm text-muted">O endereço pode estar errado, ou este conteúdo foi apagado. Vamos voltar para o começo?</p>
      <Link href="/" className={btn.primary}>
        Ir para o início
      </Link>
    </div>
  );
}
