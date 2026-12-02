/**
 * ABA 5 — ESTÁGIO
 * Primeiro dia, setores, procedimentos, cálculos, SAE, SBAR, simulador,
 * 9 certos, postura e diário de estágio.
 */
import type { Metadata } from "next";
import {
  Activity,
  Ambulance,
  Baby,
  Brain,
  Building2,
  ClipboardCheck,
  HeartHandshake,
  Hospital,
  Mic,
  NotebookPen,
  Scissors,
  ShieldCheck,
  Siren,
  Stethoscope,
  Flower2,
} from "lucide-react";
import Link from "next/link";
import { Card, IconBadge, PageHeader, Pill, SectionTitle, btn } from "@/components/ui";
import { DiarySummary } from "@/components/diary-summary";
import { PROCEDURES, SECTORS } from "@/lib/content/estagio";
import { DiaryForm } from "@/components/diary-form";
import { getDiaryEntries } from "@/lib/data";
import { Checklist, DoseCalculator, DripCalculator } from "@/components/study-widgets";

export const metadata: Metadata = { title: "Estágio" };

const SECTOR_ICONS = {
  ubs: { icon: Building2, tone: "teal" },
  "clinica-medica": { icon: Hospital, tone: "primary" },
  "clinica-cirurgica": { icon: Scissors, tone: "amber" },
  "pronto-socorro": { icon: Ambulance, tone: "pink" },
  uti: { icon: Activity, tone: "primary" },
  maternidade: { icon: Flower2, tone: "pink" },
  pediatria: { icon: Baby, tone: "teal" },
  "saude-mental": { icon: Brain, tone: "amber" },
  "centro-cirurgico": { icon: Stethoscope, tone: "primary" },
} as const;

const FIRST_DAY = [
  "Jaleco limpo, crachá e sapato fechado",
  "Estetoscópio, esfigmomanômetro e termômetro",
  "Caneta azul e preta, garrote e caderninho de bolso",
  "Relógio com ponteiro de segundos",
  "Revisar os sinais vitais normais",
  "Chegar 15 minutos antes e se apresentar à preceptora",
];

const NINE_RIGHTS = ["Paciente", "Medicamento", "Via", "Hora", "Dose", "Registro", "Orientação", "Forma", "Resposta"];


const SBAR = [
  { k: "S", t: "Situação", ex: "Sr. J., 68 anos, leito 4, 2º DPO de colecistectomia, refere dor 7/10." },
  { k: "B", t: "Breve histórico", ex: "HAS e DM2. Dipirona às 14h. Sem alergias conhecidas." },
  { k: "A", t: "Avaliação", ex: "PA 150×90, FC 98, T 37,4 °C. Ferida limpa e seca." },
  { k: "R", t: "Recomendação", ex: "Reavaliar a dor em 1 h e comunicar a enfermeira se não houver melhora." },
];

export default async function EstagioPage() {
  const entries = await getDiaryEntries();
  return (
    <div className="rise">
      <PageHeader icon={Stethoscope} tone="teal" title="Estágio" subtitle="Chegue segura, aprenda rápido e brilhe no campo." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">
            <ClipboardCheck size={20} className="text-teal-strong" aria-hidden /> Checklist do primeiro dia
          </h2>
          <Checklist items={FIRST_DAY} />
        </Card>
        <Card className="bg-gradient-to-br from-surface to-teal/50">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
            <ShieldCheck size={20} className="text-teal-strong" aria-hidden /> Os 9 certos da medicação
          </h2>
          <p className="mt-1 text-sm text-muted">Segurança do paciente (Protocolo do Ministério da Saúde)</p>
          <ol className="mt-4 grid grid-cols-3 gap-2">
            {NINE_RIGHTS.map((r, i) => (
              <li key={r} className="rounded-2xl bg-surface p-3 text-center shadow-soft">
                <span className="block font-display text-lg font-semibold text-teal-strong">{i + 1}</span>
                <span className="text-sm font-medium">{r}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <SectionTitle>Guia por setor</SectionTitle>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-3 lg:grid-cols-9">
        {SECTORS.map((s) => {
          const look = SECTOR_ICONS[s.slug as keyof typeof SECTOR_ICONS];
          return (
            <li key={s.slug}>
              <Link href={`/estagio/setor/${s.slug}`} className="flex h-full w-full flex-col items-center gap-2 rounded-3xl border border-line bg-surface p-3 text-center shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40">
                <IconBadge icon={look.icon} tone={look.tone} />
                <span className="text-sm font-semibold leading-tight">{s.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <SectionTitle>Procedimentos passo a passo</SectionTitle>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PROCEDURES.map((p) => (
          <li key={p.slug}>
            <Card as="div" className="flex items-center gap-3 p-4">
              <Link href={`/estagio/procedimento/${p.slug}`} className="flex-1 hover:underline">
                <p className="font-semibold">{p.name}</p>
                <p className="text-sm text-muted">{p.passos.length} etapas · ver passo a passo</p>
              </Link>
              <Link
                href={`/tutor?modo=simulado&voz=1&tema=${encodeURIComponent(`passo a passo do procedimento: ${p.name}`)}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary-soft px-3 text-sm font-semibold text-primary-text"
              >
                <Mic size={16} aria-hidden /> Treinar
              </Link>
            </Card>
          </li>
        ))}
      </ul>

      <SectionTitle>Cálculos de medicação</SectionTitle>
      <div className="grid gap-4 lg:grid-cols-2">
        <DripCalculator />
        <DoseCalculator />
      </div>

      <SectionTitle>Passagem de plantão (SBAR)</SectionTitle>
      <Card>
        <ol className="grid gap-3 sm:grid-cols-2">
          {SBAR.map((s) => (
            <li key={s.k} className="flex gap-3 rounded-2xl bg-surface-2 p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary font-display text-lg font-semibold text-on-primary">{s.k}</span>
              <span>
                <span className="block font-semibold">{s.t}</span>
                <span className="text-sm text-muted">{s.ex}</span>
              </span>
            </li>
          ))}
        </ol>
        <Link href="/tutor?modo=plantao&voz=1" className={btn.primary + " mt-4 w-full sm:w-auto"}>
          <Mic size={18} aria-hidden /> Treinar uma passagem por voz
        </Link>
      </Card>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {[
          { icon: Siren, tone: "pink", t: "Simulador de emergências", d: "PCR, choque, hipoglicemia, crise convulsiva. Decida a próxima ação a cada nova informação.", href: "/tutor?modo=caso&tema=" + encodeURIComponent("simulação de emergência (PCR, choque, hipoglicemia ou convulsão), decidindo a próxima ação a cada passo") },
          { icon: NotebookPen, tone: "primary", t: "SAE e evolução", d: "Monte diagnósticos, intervenções e uma evolução de enfermagem modelo, com o tutor corrigindo.", href: "/tutor?modo=caso&tema=" + encodeURIComponent("SAE: histórico, diagnósticos de enfermagem, intervenções e escrita da evolução de enfermagem") },
          { icon: HeartHandshake, tone: "teal", t: "Postura e comunicação", d: "Como se apresentar, falar com a família, pedir ajuda e receber feedback da preceptora.", href: "/tutor?modo=explique&tema=" + encodeURIComponent("postura profissional e comunicação no estágio de Enfermagem") },
        ].map((c) => (
          <Link key={c.t} href={c.href} className="block rounded-3xl border border-line bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40">
            <IconBadge icon={c.icon} tone={c.tone as "pink"} />
            <h3 className="mt-3 font-semibold">{c.t}</h3>
            <p className="text-sm text-muted">{c.d}</p>
            <Pill tone="primary" className="mt-3">
              <Mic size={13} aria-hidden /> Com o tutor
            </Pill>
          </Link>
        ))}
      </div>

      <SectionTitle>
        <span id="diario" className="scroll-mt-24">
          Diário de estágio
        </span>
      </SectionTitle>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <DiaryForm />
        </Card>
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Registros recentes</h3>
            <DiarySummary />
          </div>
          {entries.length === 0 ? (
            <p className="text-sm text-muted">Seu primeiro registro vai aparecer aqui. 📓</p>
          ) : (
            <ul className="space-y-3">
              {entries.map((e) => (
                <li key={e.id} className="rounded-2xl bg-surface-2 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">
                    {new Date(e.entry_date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })}
                    {e.sector && ` · ${e.sector}`}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{e.content}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
