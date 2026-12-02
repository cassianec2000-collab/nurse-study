"use client";
/** Mais ☰: dieta, vitaminas, exames, diabetes, perfil e configurações. */
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { useStore } from "@/lib/store";

const ITENS = [
  { href: "/mais/dieta", emoji: "🥗", title: "Dieta e água", sub: "Proteína, hidratação e dicas para o enjoo" },
  { href: "/mais/vitaminas", emoji: "💊", title: "Vitaminas", sub: "Seus suplementos do dia" },
  { href: "/mais/exames", emoji: "🧪", title: "Exames", sub: "Resultados para levar ao médico" },
  { href: "/mais/diabetes", emoji: "🩸", title: "Diabetes", sub: "Glicemia e hemoglobina glicada" },
  { href: "/mais/perfil", emoji: "🌸", title: "Meu perfil", sub: "Dados, tratamento e conta" },
  { href: "/mais/lembretes", emoji: "🔔", title: "Lembretes", sub: "Notificações e instalar o app" },
  { href: "/mais/privacidade", emoji: "🔒", title: "Privacidade e segurança", sub: "PIN, Face ID e fotos" },
];

export default function Mais() {
  const { data } = useStore();
  const diabetes = data.profile?.objective !== "emagrecer";
  const list = diabetes ? [ITENS[3], ...ITENS.filter((_, i) => i !== 3)] : ITENS;
  return (
    <div>
      <PageTitle emoji="☰" title="Mais" />
      <ul className="space-y-3">
        {list.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="press flex items-center gap-4 rounded-3xl border border-line bg-surface p-4 shadow-soft">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-aqua-soft text-3xl">{i.emoji}</span>
              <span className="flex-1">
                <span className="block text-lg font-extrabold">{i.title}</span>
                <span className="block text-sm text-muted">{i.sub}</span>
              </span>
              <span className="text-xl text-muted">›</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-xs text-muted">
        My Picadinha é um diário pessoal, feito com carinho entre amigas. Não substitui consultas, exames nem a orientação do seu médico.{" "}
        <Link href="/privacidade" className="font-bold underline">
          Política de privacidade
        </Link>
      </p>
    </div>
  );
}
