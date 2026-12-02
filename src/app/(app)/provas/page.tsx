/**
 * ABA 4 — PROVAS
 * Cronograma, questões, flashcards, banco de erros, resumos, mapas mentais e Pomodoro.
 */
import type { Metadata } from "next";
import { Calculator, CalendarDays, ClipboardList, GraduationCap, Layers, Network, NotebookPen, PenLine, Repeat, Stethoscope, Timer } from "lucide-react";
import { Card, IconBadge, PageHeader, PreviewPill, SectionTitle } from "@/components/ui";
import { ExamForm, ExamList } from "@/components/exam-form";
import { getUpcomingExams } from "@/lib/data";
import { localDateString } from "@/lib/study";
import { FlashcardDeck, Pomodoro, QuestionCard } from "@/components/study-widgets";
import { NEXT_EXAM } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Provas" };

const TOOLS = [
  { icon: ClipboardList, tone: "primary", t: "Múltipla escolha", d: "Estilo prova da faculdade" },
  { icon: PenLine, tone: "pink", t: "Discursivas", d: "Com correção comentada" },
  { icon: Stethoscope, tone: "teal", t: "Casos clínicos", d: "Raciocínio passo a passo" },
  { icon: Calculator, tone: "amber", t: "Cálculo de dosagem", d: "Gotejamento e diluição" },
  { icon: Repeat, tone: "pink", t: "Banco de erros", d: "14 questões para refazer" },
  { icon: NotebookPen, tone: "primary", t: "Resumos", d: "Gerados dos seus materiais" },
  { icon: Network, tone: "teal", t: "Mapas mentais", d: "Visão geral de cada tema" },
  { icon: Layers, tone: "amber", t: "Flashcards", d: "Repetição espaçada" },
] as const;

export default async function ProvasPage() {
  const exams = await getUpcomingExams();
  const next = exams[0];
  return (
    <div className="rise">
      <PageHeader icon={GraduationCap} tone="pink" title="Provas" subtitle="Treine do jeito que o professor cobra." />

      {/* Próxima prova (dados reais) + cronograma (prévia) */}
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
            <p className="font-display text-xl font-semibold">Cadastre sua próxima prova 👉</p>
          )}
          <div className="mt-5 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Cronograma automático</h2>
            <PreviewPill when="Etapa 5" />
          </div>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2">
            {NEXT_EXAM.plan.map((p) => (
              <li key={p.task} className={"rounded-2xl p-3 " + (p.done ? "bg-teal" : "bg-surface-2")}>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">
                  {p.day} · {p.minutes} min
                </p>
                <p className="mt-1 font-medium">{p.task}</p>
              </li>
            ))}
          </ol>
        </Card>
        <div className="space-y-5">
          <Card>
            <h2 id="nova-prova" className="mb-3 flex scroll-mt-24 items-center gap-2 font-display text-xl font-semibold">
              <CalendarDays size={20} className="text-pink-strong" aria-hidden /> Nova prova
            </h2>
            <ExamForm minDate={localDateString()} />
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">Minhas provas</h2>
            <ExamList exams={exams} />
          </Card>
        </div>
      </div>

      {/* Ferramentas */}
      <SectionTitle action={<PreviewPill when="Etapa 5" />}>Ferramentas de estudo</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TOOLS.map((tool) => (
          <li key={tool.t}>
            <button type="button" className="flex h-full w-full flex-col gap-3 rounded-3xl border border-line bg-surface p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40">
              <IconBadge icon={tool.icon} tone={tool.tone} />
              <span>
                <span className="block font-semibold">{tool.t}</span>
                <span className="text-sm text-muted">{tool.d}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-2 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionTitle>Experimente uma questão</SectionTitle>
          <QuestionCard />
        </div>
        <div>
          <SectionTitle>
            <span id="flashcards">Flashcards de hoje</span>
          </SectionTitle>
          <FlashcardDeck />
          <SectionTitle>
            <span className="flex items-center gap-2">
              <Timer size={20} aria-hidden /> Pomodoro
            </span>
          </SectionTitle>
          <Pomodoro />
        </div>
      </div>
    </div>
  );
}
