/** ESTÁGIO → Procedimento passo a passo */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Mic, Package } from "lucide-react";
import { Card, Disclaimer, PageHeader, btn } from "@/components/ui";
import { Checklist } from "@/components/study-widgets";
import { PROCEDURES } from "@/lib/content/estagio";

export const metadata: Metadata = { title: "Procedimento" };

export function generateStaticParams() {
  return PROCEDURES.map((p) => ({ slug: p.slug }));
}

export default async function ProcedimentoPage({ params }: PageProps<"/estagio/procedimento/[slug]">) {
  const { slug } = await params;
  const p = PROCEDURES.find((x) => x.slug === slug);
  if (!p) notFound();
  return (
    <div className="rise">
      <Link href="/estagio" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Estágio
      </Link>
      <PageHeader title={p.name} subtitle="Siga sempre o POP do seu campo de estágio." />
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="mb-3 font-semibold">Passo a passo (marque enquanto treina)</h2>
          <Checklist items={p.passos.map((x, i) => `${i + 1}. ${x}`)} />
        </Card>
        <div className="space-y-4">
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Package size={18} className="text-primary-text" aria-hidden /> Material
            </h2>
            <ul className="space-y-1.5">
              {p.material.map((m) => (
                <li key={m}>• {m}</li>
              ))}
            </ul>
          </Card>
          <Card className="bg-amber/60">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-amber-strong">
              <AlertTriangle size={18} aria-hidden /> Atenção
            </h2>
            <ul className="space-y-1.5">
              {p.atencao.map((m) => (
                <li key={m}>• {m}</li>
              ))}
            </ul>
          </Card>
          <Link href={`/tutor?modo=simulado&voz=1&tema=${encodeURIComponent(`passo a passo do procedimento: ${p.name}`)}`} className={btn.primary + " w-full"}>
            <Mic size={18} aria-hidden /> Treinar por voz com o tutor
          </Link>
        </div>
      </div>
      <Disclaimer className="mt-6" />
    </div>
  );
}
