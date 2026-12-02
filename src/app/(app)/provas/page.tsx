/**
 * ABA 4 — PROVAS
 * Próxima prova, cronograma automático, ferramentas (questões, flashcards, erros, resumos) e Pomodoro.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, CalendarDays, ClipboardList, Layers, Network, PenLine, Repeat, Stethoscope, Timer } from "lucide-react";
import { Card, IconBadge, PageHeader, SectionTitle } from "@/components/ui";
import { ExamForm, ExamList } from "@/components/exam-form";
import { PlanTasks } from "@/components/plan-tasks";
import { ExamGuide } from "@/components/exam-guide";
import { Pomodoro } from "@/components/study-widgets";
import { getFlashcardStats, getPlanTasks, getUpcomingExams, getWrongAttempts } from "@/lib/data";
import { localDateString } from "@/lib/study";

export const metadata: Metadata = { title: "Provas" };

export default async function ProvasPage() {
  const [exams, tasks, flash, wrong] = await Promise.all([getUpcomingExams(), getPlanTasks(), getFlashcardStats(), getWrongAttempts()]);
  const next = exams[0];
  const today = localDateString();
  const nextTasks = next ? tasks.filter((t) => t.exam_id === next.id) : [];

  const TOOLS = [
    { href: "/provas/questoes?tipo=multipla", icon: ClipboardList, tone: "primary", t: "Múltipla escolha", d: "Estilo prova da faculdade" },
    { href: "/provas/questoes?tipo=discursiva", icon: PenLine, tone: "pink", t: "Discursivas", d: "A IA corrige e dá nota" },
    { href: "/provas/questoes?tipo=caso", icon: Stethoscope, tone: "teal", t: "Casos clínicos", d: "Raciocínio passo a passo" },
    { href: "/provas/questoes?tipo=calculo", icon: Calculator, tone: "amber", t: "Cálculo de dosagem", d: "Gotejamento e diluição" },
    { href: "/provas/flashcards", icon: Layers, tone: "teal", t: "Flashcards", d: `${flash.due.length} para revisar hoje` },
    { href: "/provas/erros", icon: Repeat, tone: "pink", t: "Banco de erros", d: `${wrong.length} ${wrong.length === 1 ? "questão" : "questões"} para refazer` },
    { href: "/provas/resumos", icon: Network, tone: "primary", t: "Resumos e roteiros", d: "De qualquer tema ou material" },
    { href: "#pomodoro", icon: Timer, tone: "amber", t: "Pomodoro", d: "25 min de foco" },
  ] as const;

  return (
    <div className="rise">
      <PageHeader icon={ClipboardList} tone="pink" title="Provas" subtitle="Treine do jeito que o professor cobra." />

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          {next ? (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-20 w-20 flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-[#f5a3c7] to-[#e27fae] text-white shadow-soft">
                <span className="font-display text-3xl font-semibold leading-none">{next.inDays}</span>
                <span className="text-xs font-semibold">{next.inDays === 1 ? "dia" : "dias"}</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-muted">Próxima prova</p>
                <p className="font-display text-xl font-semibold">{next.title}</p>
                <p className="text-sm text-muted">{next.discipline}</p>
              </div>
            </div>
          ) : (
            <p className="font-display text-xl font-semibold">Cadastre sua próxima prova e eu monto o cronograma 📅</p>
          )}
          {next && (
            <>
              <h2 className="mb-3 mt-5 font-semibold">Cronograma até a prova</h2>
              <PlanTasks tasks={nextTasks} today={today} limit={8} />
              {nextTasks.length === 0 && (
                <p className="mt-2 text-sm text-muted">Toque no ícone de atualizar ↻ em “Minhas provas” para montar o cronograma.</p>
              )}
              <ExamGuide examId={next.id} title={next.title} />
            </>
          )}
        </Card>
        <div className="space-y-5">
          <Card>
            <h2 id="nova-prova" className="mb-3 flex scroll-mt-24 items-center gap-2 font-display text-xl font-semibold">
              <CalendarDays size={20} className="text-pink-strong" aria-hidden /> Nova prova
            </h2>
            <ExamForm minDate={today} />
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">Minhas provas</h2>
            <ExamList exams={exams} />
          </Card>
        </div>
      </div>

      <SectionTitle>Ferramentas de estudo</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TOOLS.map((tool) => (
          <li key={tool.t}>
            <Link href={tool.href} className="flex h-full w-full flex-col gap-3 rounded-3xl border border-line bg-surface p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40">
              <IconBadge icon={tool.icon} tone={tool.tone} />
              <span>
                <span className="block font-semibold">{tool.t}</span>
                <span className="text-sm text-muted">{tool.d}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <SectionTitle>
        <span id="pomodoro" className="flex scroll-mt-24 items-center gap-2">
          <Timer size={20} aria-hidden /> Pomodoro
        </span>
      </SectionTitle>
      <div className="max-w-md">
        <Pomodoro />
      </div>
    </div>
  );
}
