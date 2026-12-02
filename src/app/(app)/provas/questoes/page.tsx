import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { QuizClient } from "./quiz-client";
import { getTutorData } from "@/lib/data";
import { DISCIPLINES } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Questões" };

/** PROVAS → Questões estilo prova */
export default async function QuestoesPage({ searchParams }: PageProps<"/provas/questoes">) {
  const [params, data] = await Promise.all([searchParams, getTutorData()]);
  const tipo = typeof params.tipo === "string" ? params.tipo : "multipla";
  return (
    <div className="rise">
      <Link href="/provas" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Provas
      </Link>
      <PageHeader icon={ClipboardList} tone="pink" title="Questões" subtitle="Treine com questões no estilo da sua prova, com correção comentada." />
      <QuizClient materials={data.materials} disciplines={DISCIPLINES.map((d) => d.name)} initialType={tipo} />
    </div>
  );
}
