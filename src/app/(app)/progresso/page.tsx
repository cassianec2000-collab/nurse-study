/**
 * ABA 7 — PROGRESSO
 * Horas estudadas, sequência, acerto por disciplina, pontos fracos, conquistas e metas.
 */
import type { Metadata } from "next";
import { ChartNoAxesColumnIncreasing, Clock, Flame, Lock, Medal, Target, TrendingDown, Trophy } from "lucide-react";
import Link from "next/link";
import { Card, IconBadge, PageHeader, Pill, ProgressBar, SectionTitle } from "@/components/ui";
import { getProgressStats, getStudyOverview, getViewer } from "@/lib/data";
import { formatMinutes } from "@/lib/study";

export const metadata: Metadata = { title: "Progresso" };

export default async function ProgressoPage() {
  const [viewer, overview, stats] = await Promise.all([getViewer(), getStudyOverview(), getProgressStats()]);
  const unlocked = stats.achievements.filter((a) => a.unlocked).length;
  const WEEK = overview.week;
  const totalWeek = overview.weekTotal;
  const goal = viewer.dailyGoalMinutes;
  // A escala do gráfico vai até o maior valor entre o melhor dia e a meta
  const maxDay = Math.max(goal, ...WEEK.map((d) => d.minutes));
  const best = WEEK.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  const weeklyGoalHours = Math.round((goal * 7) / 60);

  return (
    <div className="rise">
      <PageHeader icon={ChartNoAxesColumnIncreasing} title="Progresso" subtitle="Veja o quanto você já evoluiu." />

      {/* Números principais */}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: Clock, tone: "primary", label: "Nesta semana", value: formatMinutes(totalWeek) },
          { icon: Flame, tone: "pink", label: "Sequência", value: `${overview.streak} ${overview.streak === 1 ? "dia" : "dias"}` },
          { icon: Target, tone: "teal", label: "Acerto geral", value: stats.overall === null ? "—" : `${stats.overall}%` },
          { icon: Trophy, tone: "amber", label: "Conquistas", value: `${unlocked} de ${stats.achievements.length}` },
        ].map((s) => (
          <li key={s.label}>
            <Card as="div" className="p-4">
              <IconBadge icon={s.icon} tone={s.tone as "primary"} size="sm" />
              <p className="mt-3 text-sm text-muted">{s.label}</p>
              <p className="font-display text-2xl font-semibold">{s.value}</p>
            </Card>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Gráfico: minutos por dia (uma só série, uma só cor) */}
        <Card>
          <h2 className="font-semibold">Tempo de estudo por dia</h2>
          <p className="text-sm text-muted">
            {best.minutes > 0 ? `Seu melhor dia foi ${best.day}: ${formatMinutes(best.minutes)}.` : "Seus estudos desta semana aparecem aqui."}
          </p>
          <figure className="mt-5">
            <div className="relative flex h-44 items-end gap-2 border-b border-line" aria-hidden>
              {/* Linha de referência da meta diária (60 min) */}
              <div
                className="absolute inset-x-0 border-t border-dashed border-muted/50"
                style={{ bottom: `${(goal / maxDay) * 100}%` }}
              >
                <span className="absolute -top-5 right-0 text-xs text-muted">meta {formatMinutes(goal)}</span>
              </div>
              {WEEK.map((d) => (
                <div key={d.day} className="group relative flex h-full flex-1 items-end">
                  {/* barra mínima visível para dias sem estudo */}
                  <div
                    className="w-full rounded-t-[4px] bg-primary transition group-hover:brightness-110"
                    style={{ height: d.minutes > 0 ? `${Math.max(3, (d.minutes / maxDay) * 100)}%` : "0%" }}
                  />
                  <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-bg group-hover:block">
                    {formatMinutes(d.minutes)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2 text-center text-xs text-muted" aria-hidden>
              {WEEK.map((d) => (
                <span key={d.day} className={"flex-1" + (d.isToday ? " font-bold text-ink" : "")}>
                  {d.day}
                </span>
              ))}
            </div>
            {/* Versão em tabela para leitores de tela */}
            <table className="sr-only">
              <caption>Minutos estudados por dia nesta semana</caption>
              <tbody>
                {WEEK.map((d) => (
                  <tr key={d.day}>
                    <th scope="row">{d.day}</th>
                    <td>{formatMinutes(d.minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        </Card>

        {/* Acerto por disciplina */}
        <Card>
          <h2 className="font-semibold">Acerto por disciplina</h2>
          <p className="text-sm text-muted">Nas questões dos últimos 30 dias ({stats.totalAttempts} respondidas).</p>
          {stats.accuracy.length === 0 && (
            <p className="mt-4 text-sm text-muted">
              Responda questões em <Link href="/provas/questoes" className="font-semibold text-primary-text underline">Provas → Questões</Link> para ver seu acerto aqui.
            </p>
          )}
          <ul className="mt-4 space-y-4">
            {stats.accuracy.map((a) => (
              <li key={a.discipline}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{a.discipline}</span>
                  <span className="tabular-nums text-muted">
                    {a.pct}% <span className="text-xs">({a.total})</span>
                  </span>
                </div>
                <ProgressBar value={a.pct} tone={a.pct >= 70 ? "teal" : a.pct >= 50 ? "amber" : "pink"} label={`Acerto em ${a.discipline}`} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <SectionTitle>Pontos para reforçar</SectionTitle>
      {stats.mistakes.length === 0 && <p className="text-sm text-muted">Quando você errar algo com o tutor, o tema aparece aqui para revisar. 💜</p>}
      <ul className="grid gap-3 sm:grid-cols-3">
        {stats.mistakes.map((w) => (
          <li key={w.topic}>
            <Card as="div" className="p-4">
              <div className="flex items-center gap-2">
                <TrendingDown size={18} className="text-pink-strong" aria-hidden />
                <p className="font-semibold">{w.topic}</p>
              </div>
              <p className="mt-1 text-sm text-muted">{w.discipline || "Erro com o tutor"}</p>
              <Link href={`/tutor?modo=explique&tema=${encodeURIComponent(w.topic)}`} className="mt-3 inline-block text-sm font-semibold text-primary-text hover:underline">
                Revisar com o tutor →
              </Link>
            </Card>
          </li>
        ))}
      </ul>

      <SectionTitle>Conquistas</SectionTitle>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.achievements.map((a) => (
          <li key={a.title}>
            <Card as="div" className={"flex items-center gap-3 p-4 " + (a.unlocked ? "" : "opacity-60")}>
              <span
                className={
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-full " +
                  (a.unlocked ? "bg-gradient-to-br from-[#f5c86a] to-[#e27fae] text-white" : "bg-surface-2 text-muted")
                }
              >
                {a.unlocked ? <Medal size={22} aria-label="Conquistada" /> : <Lock size={20} aria-label="Bloqueada" />}
              </span>
              <span>
                <span className="block font-semibold leading-tight">{a.title}</span>
                <span className="text-sm text-muted">{a.desc}</span>
              </span>
            </Card>
          </li>
        ))}
      </ul>

      <SectionTitle>Metas da semana</SectionTitle>
      <Card>
        <ul className="space-y-4">
          {[
            { t: `Estudar ${weeklyGoalHours} horas`, done: totalWeek / 60, total: weeklyGoalHours, unit: "h" },
            { t: "Responder 50 questões no mês", done: Math.min(stats.totalAttempts, 50), total: 50, unit: "" },
            { t: "5 conversas com o tutor", done: Math.min(stats.tutorSessions, 5), total: 5, unit: "" },
          ].map((g) => (
            <li key={g.t}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium">{g.t}</span>
                <span className="tabular-nums text-muted">
                  {Number(g.done.toFixed(1)).toLocaleString("pt-BR")}
                  {g.unit} de {g.total}
                  {g.unit}
                </span>
              </div>
              <ProgressBar value={(g.done / g.total) * 100} tone="teal" label={g.t} />
            </li>
          ))}
        </ul>
        <Pill tone="teal" className="mt-4">
          {overview.weekTotal >= viewer.dailyGoalMinutes * 3 ? "Você está no ritmo! 💜" : "Cada minuto conta. Bora! 💜"}
        </Pill>
      </Card>
    </div>
  );
}
