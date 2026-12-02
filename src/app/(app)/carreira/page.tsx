/**
 * ABA 6 — CARREIRA
 * Entrevista por voz, currículo, concursos, especializações, bem-estar e metas.
 */
import type { Metadata } from "next";
import { Award, BriefcaseMedical, Compass, FileUser, Leaf, Mic, Mountain, Sprout, TreeDeciduous } from "lucide-react";
import { Card, IconBadge, PageHeader, Pill, ProgressBar, SectionTitle, btn } from "@/components/ui";

export const metadata: Metadata = { title: "Carreira" };

const GOALS = [
  { horizon: "1 ano", icon: Sprout, tone: "teal", goal: "Formar com boas notas e passar no estágio da UTI", pct: 55 },
  { horizon: "5 anos", icon: TreeDeciduous, tone: "primary", goal: "Residência em Terapia Intensiva concluída", pct: 10 },
  { horizon: "10 anos", icon: Mountain, tone: "pink", goal: "Coordenar uma equipe de enfermagem e dar aulas", pct: 3 },
] as const;

export default function CarreiraPage() {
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
          <button type="button" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-white px-5 font-semibold text-[#5b3fb0]">
            <Mic size={18} aria-hidden /> Começar entrevista
          </button>
        </div>
      </section>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {[
          { icon: FileUser, tone: "primary", t: "Currículo e carta", d: "Monte um currículo de enfermagem e uma carta de apresentação." },
          { icon: Award, tone: "pink", t: "Concursos e residência", d: "Editais, conteúdos mais cobrados e plano de estudos." },
          { icon: Compass, tone: "teal", t: "Especializações", d: "UTI, obstetrícia, saúde da família, estomaterapia, auditoria…" },
          { icon: Leaf, tone: "amber", t: "Bem-estar", d: "Sono, pausas, limites e sinais de alerta de burnout." },
        ].map((c) => (
          <Card key={c.t} className="flex gap-4">
            <IconBadge icon={c.icon} tone={c.tone as "primary"} />
            <div>
              <h3 className="font-semibold">{c.t}</h3>
              <p className="text-sm text-muted">{c.d}</p>
            </div>
          </Card>
        ))}
      </div>

      <SectionTitle action={<button type="button" className="text-sm font-semibold text-primary-text hover:underline">Editar metas</button>}>
        Minhas metas
      </SectionTitle>
      <ol className="grid gap-4 lg:grid-cols-3">
        {GOALS.map((g) => (
          <li key={g.horizon}>
            <Card as="div" className="h-full">
              <div className="flex items-center gap-3">
                <IconBadge icon={g.icon} tone={g.tone} />
                <p className="font-display text-xl font-semibold">{g.horizon}</p>
              </div>
              <p className="mt-3 min-h-12">{g.goal}</p>
              <div className="mt-3">
                <ProgressBar value={g.pct} tone={g.tone} label={`Progresso da meta de ${g.horizon}`} />
                <p className="mt-1 text-sm text-muted">{g.pct}% do caminho</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>

      <Card className="mt-5 bg-gradient-to-br from-surface to-pink/60">
        <h2 className="flex items-center gap-2 font-semibold">
          <Leaf size={18} className="text-pink-strong" aria-hidden /> Check-in de bem-estar
        </h2>
        <p className="mt-1 text-muted">Como você está se sentindo hoje?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["😌 Tranquila", "🙂 Bem", "😐 Cansada", "😟 Sobrecarregada"].map((m) => (
            <button key={m} type="button" className={btn.ghost}>
              {m}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          Se estiver difícil, você não está sozinha: o CVV atende 24h pelo telefone 188 ou em cvv.org.br.
        </p>
      </Card>
    </div>
  );
}
