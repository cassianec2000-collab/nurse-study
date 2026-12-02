/**
 * ABA 1 — INÍCIO
 * Saudação, atalho do microfone, meta do dia, sequência de dias e próximos passos.
 */
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  CalendarDays,
  Flame,
  Layers,
  Lightbulb,
  Mic,
  Stethoscope,
  Target,
} from "lucide-react";
import { Card, Disclaimer, IconBadge, Pill, ProgressRing, SectionTitle, btn } from "@/components/ui";
import { GreetingText } from "@/components/greeting-text";
import { MATERIALS, NEXT_EXAM, SAMPLE_USER } from "@/lib/sample-data";
import { formatMinutes, goalPercent } from "@/lib/study";

export default function HomePage() {
  const u = SAMPLE_USER;
  const pct = goalPercent(u.todayMinutes, u.goalMinutes);
  const week = ["S", "T", "Q", "Q", "S", "S", "D"];

  return (
    <div className="rise">
      {/* Saudação + microfone */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#7a5bd6] via-[#9b7cf0] to-[#e9a3c6] p-6 text-white shadow-soft sm:p-8">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/15" aria-hidden />
        <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-white/85">{u.semester}º semestre · Enfermagem</p>
            <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">
              <GreetingText name={u.name} />
            </h1>
            <p className="mt-2 max-w-md text-white/90">
              Faltam <strong>{NEXT_EXAM.inDays} dias</strong> para a prova de {NEXT_EXAM.discipline}. Que tal 15 minutos de
              simulado oral agora?
            </p>
          </div>
          <Link
            href="/tutor"
            className="group flex items-center gap-4 self-start rounded-full bg-white/95 py-2 pl-2 pr-6 font-semibold text-[#5b3fb0] shadow-lg transition hover:bg-white sm:self-auto"
          >
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#9b7cf0] to-[#e27fae] text-white">
              <span className="ripple absolute inset-0 rounded-full bg-[#9b7cf0]" aria-hidden />
              <Mic size={26} className="relative" aria-hidden />
            </span>
            Falar com o tutor
          </Link>
        </div>
      </section>

      {/* Meta, sequência, flashcards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="flex items-center gap-5">
          <ProgressRing value={pct} size={104}>
            <span className="font-display text-2xl font-semibold">{pct}%</span>
          </ProgressRing>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
              <Target size={16} aria-hidden /> Meta do dia
            </p>
            <p className="mt-1 font-display text-2xl font-semibold">
              {formatMinutes(u.todayMinutes)} <span className="text-base font-normal text-muted">de {formatMinutes(u.goalMinutes)}</span>
            </p>
            <p className="mt-1 text-sm text-muted">Só mais {u.goalMinutes - u.todayMinutes} min!</p>
          </div>
        </Card>

        <Card>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
            <Flame size={16} className="text-pink-strong" aria-hidden /> Sequência
          </p>
          <p className="mt-1 font-display text-2xl font-semibold">{u.streakDays} dias seguidos</p>
          <ol className="mt-3 flex justify-between gap-1" aria-label="Dias estudados nesta semana">
            {week.map((d, i) => {
              const done = i < 5;
              const today = i === 4;
              return (
                <li key={i} className="flex flex-col items-center gap-1">
                  <span
                    className={
                      "flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold " +
                      (done ? "bg-gradient-to-br from-[#f5a3c7] to-[#e27fae] text-white" : "bg-surface-2 text-muted") +
                      (today ? " ring-2 ring-pink-strong ring-offset-2 ring-offset-surface" : "")
                    }
                  >
                    {done ? <Flame size={16} aria-label="estudou" /> : d}
                  </span>
                  <span className="text-[0.7rem] text-muted" aria-hidden>
                    {d}
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>

        <Card className="flex flex-col justify-between sm:col-span-2 lg:col-span-1">
          <div className="flex items-start gap-3">
            <IconBadge icon={Layers} tone="teal" />
            <div>
              <p className="font-semibold">{u.dueFlashcards} flashcards para revisar</p>
              <p className="text-sm text-muted">A repetição espaçada escolheu os de hoje.</p>
            </div>
          </div>
          <Link href="/provas#flashcards" className={btn.soft + " mt-4"}>
            Revisar agora <ArrowRight size={18} aria-hidden />
          </Link>
        </Card>
      </div>

      {/* Próxima prova */}
      <SectionTitle
        action={
          <Link href="/provas" className="text-sm font-semibold text-primary-text hover:underline">
            Ver cronograma
          </Link>
        }
      >
        Plano de hoje
      </SectionTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <IconBadge icon={CalendarDays} tone="pink" />
          <div className="flex-1">
            <p className="font-semibold">{NEXT_EXAM.title}</p>
            <p className="text-sm text-muted">{NEXT_EXAM.discipline} · em {NEXT_EXAM.inDays} dias</p>
          </div>
          <Pill tone="pink">Cronograma automático</Pill>
        </div>
        <ul className="mt-4 space-y-2">
          {NEXT_EXAM.plan.slice(0, 3).map((p) => (
            <li key={p.task} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3">
              <span
                className={
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 " +
                  (p.done ? "border-teal-strong bg-teal-strong text-white" : "border-line")
                }
                aria-label={p.done ? "Concluído" : "Pendente"}
              >
                {p.done && "✓"}
              </span>
              <span className={"flex-1 " + (p.done ? "text-muted line-through" : "")}>{p.task}</span>
              <span className="text-sm text-muted">
                {p.day} · {p.minutes}min
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Continuar + dica */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <BookOpenText size={18} className="text-primary-text" aria-hidden /> Continue de onde parou
          </h2>
          <ul className="space-y-2">
            {MATERIALS.slice(0, 2).map((m) => (
              <li key={m.id}>
                <Link href="/materiais" className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2 hover:bg-surface-2">
                  <span>
                    <span className="block font-medium">{m.title}</span>
                    <span className="block text-sm text-muted">{m.discipline}</span>
                  </span>
                  <ArrowRight size={18} className="text-muted" aria-hidden />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/estagio" className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2 hover:bg-surface-2">
                <span>
                  <span className="block font-medium">Diário de estágio – Clínica Médica</span>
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
          <Pill tone="teal" className="mt-3">Fonte: PHTLS / protocolos de APH</Pill>
        </Card>
      </div>

      <Disclaimer className="mt-6" />
    </div>
  );
}
