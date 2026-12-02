/** ESTÁGIO → Guia de um setor */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpenCheck, ClipboardList, Mic, ShieldCheck } from "lucide-react";
import { Card, Disclaimer, PageHeader, btn } from "@/components/ui";
import { SECTORS } from "@/lib/content/estagio";

export const metadata: Metadata = { title: "Guia do setor" };

export function generateStaticParams() {
  return SECTORS.map((s) => ({ slug: s.slug }));
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
          {i}
        </li>
      ))}
    </ul>
  );
}

export default async function SetorPage({ params }: PageProps<"/estagio/setor/[slug]">) {
  const { slug } = await params;
  const s = SECTORS.find((x) => x.slug === slug);
  if (!s) notFound();
  return (
    <div className="rise">
      <Link href="/estagio" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Estágio
      </Link>
      <PageHeader title={s.name} subtitle={s.resumo} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <ClipboardList size={18} className="text-primary-text" aria-hidden /> Rotina do setor
          </h2>
          <List items={s.rotina} />
        </Card>
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <ShieldCheck size={18} className="text-teal-strong" aria-hidden /> Cuidados essenciais
          </h2>
          <List items={s.cuidados} />
        </Card>
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <BookOpenCheck size={18} className="text-pink-strong" aria-hidden /> Estude antes de ir
          </h2>
          <List items={s.estudarAntes} />
        </Card>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={`/tutor?modo=simulado&voz=1&tema=${encodeURIComponent(`estágio em ${s.name}`)}`} className={btn.primary}>
          <Mic size={18} aria-hidden /> Simulado oral sobre {s.name}
        </Link>
        <Link href={`/tutor?modo=caso&tema=${encodeURIComponent(`caso clínico típico de ${s.name}`)}`} className={btn.soft}>
          Caso clínico do setor
        </Link>
      </div>
      <Disclaimer className="mt-6" />
    </div>
  );
}
