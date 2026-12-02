/**
 * ABA 6 — CARREIRA
 * Entrevista por voz, currículo, concursos, especializações, bem-estar e metas.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Award, BriefcaseMedical, Compass, FileUser, Leaf, Mic } from "lucide-react";
import { Card, IconBadge, PageHeader, Pill, SectionTitle } from "@/components/ui";
import { CareerGoals, WellbeingCheckin } from "@/components/career-forms";
import { getCareerGoals } from "@/lib/data";

export const metadata: Metadata = { title: "Carreira" };

const tutor = (modo: string, tema: string) => `/tutor?modo=${modo}&tema=${encodeURIComponent(tema)}`;

const TOPICS = [
  { icon: FileUser, tone: "primary", t: "Currículo e carta", d: "Monte um currículo de enfermagem e uma carta de apresentação, com o tutor te guiando.", href: tutor("explique", "como montar meu currículo de enfermagem e minha carta de apresentação, passo a passo, a partir das minhas experiências") },
  { icon: Award, tone: "pink", t: "Concursos e residência", d: "Como funcionam, conteúdos que mais caem e plano de estudos.", href: tutor("explique", "concursos públicos e residência em Enfermagem: como funcionam, conteúdos mais cobrados (SUS, legislação, fundamentos) e como me preparar") },
  { icon: Compass, tone: "teal", t: "Especializações", d: "UTI, obstetrícia, saúde da família, estomaterapia, auditoria e mais.", href: tutor("explique", "especializações em Enfermagem: áreas, rotina, mercado de trabalho e como escolher a minha") },
  { icon: Leaf, tone: "amber", t: "Bem-estar e burnout", d: "Sono, pausas, limites e sinais de alerta de esgotamento.", href: tutor("explique", "bem-estar da estudante de Enfermagem e prevenção de burnout: sinais de alerta e hábitos práticos") },
] as const;

export default async function CarreiraPage() {
  const goals = await getCareerGoals();
  return (
    <div className="rise">
      <PageHeader icon={BriefcaseMedical} tone="amber" title="Carreira" subtitle="Do estágio ao emprego dos sonhos, no seu ritmo." />

      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#2a2148] to-[#5b3fb0] p-6 text-white shadow-soft sm:p-8">
        <div className="absolute -right-12 -top-12 h-52 w-52 rounded-full bg-[#e27fae]/30 blur-2xl" aria-hidden />
        <div className="relative">
          <Pill className="bg-white/15 text-white">Treino por voz</Pill>
          <h2 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">Simulação de entrevista de emprego</h2>
          <p className="mt-2 max-w-lg text-white/85">
            O tutor faz o papel de recrutadora de um hospital, pergunta, escuta suas respostas e te devolve dicas de melhoria.
          </p>
          <Link href="/tutor?modo=entrevista&voz=1" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-white px-5 font-semibold text-[#5b3fb0]">
            <Mic size={18} aria-hidden /> Começar entrevista
          </Link>
        </div>
      </section>

      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {TOPICS.map((c) => (
          <li key={c.t}>
            <Link href={c.href} className="flex h-full gap-4 rounded-3xl border border-line bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40">
              <IconBadge icon={c.icon} tone={c.tone} />
              <div>
                <h3 className="font-semibold">{c.t}</h3>
                <p className="text-sm text-muted">{c.d}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary-text">
                  <Mic size={14} aria-hidden /> Conversar com o tutor
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <SectionTitle>Minhas metas</SectionTitle>
      <CareerGoals goals={goals} />

      <Card className="mt-5 bg-gradient-to-br from-surface to-pink/60">
        <h2 className="flex items-center gap-2 font-semibold">
          <Leaf size={18} className="text-pink-strong" aria-hidden /> Check-in de bem-estar
        </h2>
        <p className="mt-1 text-muted">Como você está se sentindo hoje?</p>
        <WellbeingCheckin />
        <p className="mt-3 text-xs text-muted">Se estiver difícil, você não está sozinha: o CVV atende 24h pelo telefone 188 ou em cvv.org.br.</p>
      </Card>
    </div>
  );
}
