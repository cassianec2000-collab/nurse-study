/**
 * ABA 1 — INÍCIO
 * Saudação, atalho do microfone, meta do dia, sequência de dias e próxima prova.
 * Meta, sequência e provas vêm do banco (Etapa 2). Partes marcadas como "Prévia"
 * ganham vida nas próximas etapas.
 */
import Link from "next/link";
import { ArrowRight, BookOpenText, CalendarDays, CalendarPlus, Flame, Layers, Lightbulb, ListChecks, MessageCircleHeart, NotebookPen, Route, Sparkles, Stethoscope, Target } from "lucide-react";
import { Card, Disclaimer, IconBadge, Pill, ProgressRing, SectionTitle, btn, cx } from "@/components/ui";
import { GreetingText } from "@/components/greeting-text";
import { QuickLog } from "@/components/quick-log";
import { WelcomeForm } from "@/components/welcome-form";
import { InstallCard } from "@/components/install-app";
import { getFlashcardStats, getPlanTasks, getStudyOverview, getUpcomingExams, getViewer, listMaterials } from "@/lib/data";
import { PlanTasks } from "@/components/plan-tasks";
import { formatMinutes, goalPercent } from "@/lib/study";

function countdownText(days: number) {
  if (days === 0) return "é hoje! Você consegue 💜";
  if (days === 1) return "é amanhã";
  return `em ${days} dias`;
}

export default async function HomePage() {
  const [viewer, overview, exams, tasks, flash, materials] = await Promise.all([getViewer(), getStudyOverview(), getUpcomingExams(), getPlanTasks(), getFlashcardStats(), listMaterials()]);
  const todayTasks = tasks.filter((t) => t.task_date <= overview.today);
  const goal = viewer.dailyGoalMinutes;
  const pct = goalPercent(overview.todayMinutes, goal);
  const remaining = Math.max(0, goal - overview.todayMinutes);
  const exam = exams[0];

  return (
    <div className="rise">
      {/* Boas-vindas para quem acabou de chegar */}
      {viewer.needsOnboarding && <WelcomeForm name={viewer.name === "Estudante" ? "" : viewer.name} semester={viewer.semester} />}

      {/* Saudação + microfone */}
      <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#7a5bd6] via-[#9b7cf0] to-[#e9a3c6] p-5 text-white shadow-soft sm:rounded-[2rem] sm:p-8">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/15" aria-hidden />
        <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-white/85 sm:text-sm sm:normal-case sm:tracking-normal">
              {viewer.semester ? `${viewer.semester}º semestre · ` : ""}Enfermagem
            </p>
            <h1 className="mt-1 break-words font-display text-[1.7rem] font-semibold leading-tight sm:text-4xl">
              <GreetingText name={viewer.firstName} />
            </h1>
            <p className="mt-2 max-w-md text-[0.95rem] leading-snug text-white/90 sm:text-base">
              {exam ? (
                <>
                  A prova de {exam.discipline} {countdownText(exam.inDays)}. Que tal pedir ao tutor um roteiro de estudo?
                </>
              ) : (
                <>Pronta para estudar? Tire dúvidas, peça resumos ou faça questões com o tutor.</>
              )}
            </p>
          </div>
          <Link
            href="/tutor"
            className="group flex items-center gap-3 self-start rounded-full bg-white/95 py-1.5 pl-1.5 pr-5 font-semibold text-[#5b3fb0] shadow-lg transition hover:bg-white sm:gap-4 sm:self-auto sm:py-2 sm:pl-2 sm:pr-6"
          >
            <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#9b7cf0] to-[#e27fae] text-white sm:h-14 sm:w-14">
              <span className="ripple absolute inset-0 rounded-full bg-[#9b7cf0]" aria-hidden />
              <MessageCircleHeart size={22} className="relative" aria-hidden />
            </span>
            Conversar com o tutor
          </Link>
        </div>
      </section>

      {/* Estude com IA: atalhos para as ferramentas inteligentes */}
      <section aria-labelledby="ia-titulo" className="mt-5">
        <h2 id="ia-titulo" className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">
          <Sparkles size={20} className="text-primary-text" aria-hidden /> Estude com IA
        </h2>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {(
            [
              { href: "/tutor", icon: MessageCircleHeart, tone: "primary", t: "Tirar dúvidas", d: "Chat por texto ou voz" },
              { href: "/provas/resumos", icon: NotebookPen, tone: "pink", t: "Resumo de um tema", d: "Resumos e mapas mentais" },
              { href: "/provas/flashcards", icon: Layers, tone: "teal", t: "Flashcards", d: "Criados pela IA" },
              { href: "/provas/questoes", icon: ListChecks, tone: "amber", t: "Questões", d: "Com correção comentada" },
              { href: "/provas/resumos", icon: Route, tone: "primary", t: "Roteiro da prova", d: "O que estudar primeiro" },
            ] as const
          ).map((c) => (
            <li key={c.t} className="last:col-span-2 lg:last:col-span-1">
              <Link href={c.href} className="flex h-full flex-col gap-2 rounded-3xl border border-line bg-surface p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40">
                <IconBadge icon={c.icon} tone={c.tone} size="sm" />
                <span>
                  <span className="block font-semibold leading-tight">{c.t}</span>
                  <span className="text-sm text-muted">{c.d}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Meta, sequência, flashcards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <div className="flex items-center gap-5">
            <ProgressRing value={pct} size={92}>
              <span className="font-display text-2xl font-semibold">{pct}%</span>
            </ProgressRing>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
                <Target size={16} aria-hidden /> Meta do dia
              </p>
              <p className="mt-1 font-display text-2xl font-semibold">
                {formatMinutes(overview.todayMinutes)}{" "}
                <span className="text-base font-normal text-muted">de {formatMinutes(goal)}</span>
              </p>
              <p className="mt-1 text-sm text-muted">{remaining > 0 ? `Só mais ${formatMinutes(remaining)}!` : "Meta batida! 🎉"}</p>
            </div>
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <QuickLog />
          </div>
        </Card>

        <Card>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
            <Flame size={16} className="text-pink-strong" aria-hidden /> Sequência
          </p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {overview.streak === 0 ? "Comece hoje!" : `${overview.streak} ${overview.streak === 1 ? "dia" : "dias"} seguidos`}
          </p>
          <ol className="mt-3 flex justify-between gap-1" aria-label="Dias estudados nesta semana">
            {overview.week.map((d) => {
              const done = d.minutes > 0;
              return (
                <li key={d.date} className="flex flex-col items-center gap-1">
                  <span
                    className={cx(
                      "flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold",
                      done ? "bg-gradient-to-br from-[#f5a3c7] to-[#e27fae] text-white" : "bg-surface-2 text-muted",
                      d.isToday && "ring-2 ring-pink-strong ring-offset-2 ring-offset-surface",
                    )}
                    aria-label={`${d.day}: ${done ? "estudou" : "não estudou"}`}
                  >
                    {done ? <Flame size={16} aria-hidden /> : d.day.charAt(0)}
                  </span>
                  <span className="text-[0.7rem] text-muted" aria-hidden>
                    {d.day.charAt(0)}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm text-muted">Estude pelo menos 1 minuto por dia para manter a chama acesa.</p>
        </Card>

        <Card className="flex flex-col justify-between sm:col-span-2 lg:col-span-1">
          <div className="flex items-start gap-3">
            <IconBadge icon={Layers} tone="teal" />
            <div>
              <p className="font-semibold">
                {flash.due.length ? `${flash.due.length} flashcards para revisar` : "Flashcards em dia! 🎉"}
              </p>
              <p className="text-sm text-muted">{flash.due.length ? "A repetição espaçada escolheu os de hoje." : "Crie cartões novos com a IA a partir dos seus materiais."}</p>
            </div>
          </div>
          <Link href="/provas/flashcards" className={btn.soft + " mt-4"}>
            {flash.due.length ? "Revisar agora" : "Abrir flashcards"} <ArrowRight size={18} aria-hidden />
          </Link>
        </Card>
      </div>

      {/* Instalar o app no celular */}
      <InstallCard />

      {/* Próxima prova */}
      <SectionTitle
        action={
          <Link href="/provas" className="text-sm font-semibold text-primary-text hover:underline">
            Minhas provas
          </Link>
        }
      >
        Próxima prova
      </SectionTitle>
      {exam ? (
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <IconBadge icon={CalendarDays} tone="pink" />
            <div className="flex-1">
              <p className="font-semibold">{exam.title}</p>
              <p className="text-sm text-muted">
                {exam.discipline} · {countdownText(exam.inDays)}
              </p>
            </div>
          </div>
          <h3 className="mb-2 mt-4 text-sm font-semibold text-muted">Tarefas de hoje</h3>
          {todayTasks.length ? (
            <PlanTasks tasks={todayTasks} today={overview.today} limit={4} />
          ) : (
            <p className="text-sm text-muted">Nada pendente para hoje no cronograma. Aproveite para revisar flashcards! 💜</p>
          )}
        </Card>
      ) : (
        <Card className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <IconBadge icon={CalendarPlus} tone="pink" />
          <div className="flex-1">
            <p className="font-semibold">Nenhuma prova cadastrada</p>
            <p className="text-sm text-muted">Cadastre a data e eu faço a contagem regressiva (e, em breve, o cronograma).</p>
          </div>
          <Link href="/provas#nova-prova" className={btn.primary}>
            Cadastrar prova
          </Link>
        </Card>
      )}

      {/* Continuar + dica */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold">
              <BookOpenText size={18} className="text-primary-text" aria-hidden /> Continue de onde parou
            </h2>
          </div>
          <ul className="space-y-2">
            {materials.length === 0 && (
              <li>
                <Link href="/materiais" className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2 hover:bg-surface-2">
                  <span>
                    <span className="block font-medium">Envie seu primeiro material</span>
                    <span className="block text-sm text-muted">PDF, foto do caderno ou slides</span>
                  </span>
                  <ArrowRight size={18} className="text-muted" aria-hidden />
                </Link>
              </li>
            )}
            {materials.slice(0, 2).map((m) => (
              <li key={m.id}>
                <Link href={`/materiais/${m.id}`} className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2 hover:bg-surface-2">
                  <span>
                    <span className="block font-medium">{m.title}</span>
                    <span className="block text-sm text-muted">{m.discipline}</span>
                  </span>
                  <ArrowRight size={18} className="text-muted" aria-hidden />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/estagio#diario" className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2 hover:bg-surface-2">
                <span>
                  <span className="block font-medium">Diário de estágio</span>
                  <span className="block text-sm text-muted">Escreva o registro de hoje</span>
                </span>
                <Stethoscope size={18} className="text-muted" aria-hidden />
              </Link>
            </li>
          </ul>
        </Card>
        <Card className="bg-gradient-to-br from-surface to-surface-2">
          <h2 className="mb-2 flex items-center gap-2 font-semibold">
            <Lightbulb size={18} className="text-amber-strong" aria-hidden /> Mnemônico do dia
          </h2>
          <p className="font-display text-xl leading-snug">“ABCDE do trauma”</p>
          <p className="mt-2 text-muted">
            <strong className="text-ink">A</strong>irway (vias aéreas e coluna cervical) · <strong className="text-ink">B</strong>reathing (respiração) ·{" "}
            <strong className="text-ink">C</strong>irculation (circulação e hemorragias) · <strong className="text-ink">D</strong>isability (neurológico) ·{" "}
            <strong className="text-ink">E</strong>xposure (exposição e controle da temperatura).
          </p>
          <Pill tone="teal" className="mt-3">
            Fonte: PHTLS / protocolos de APH
          </Pill>
        </Card>
      </div>

      <Disclaimer className="mt-6" />
    </div>
  );
}
