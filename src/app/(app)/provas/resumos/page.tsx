import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, NotebookPen } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { NotesClient } from "./notes-client";
import { getNotes, getTutorData } from "@/lib/data";
import { DISCIPLINES } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Resumos e roteiros" };

/** PROVAS → Resumos inteligentes, mapas mentais e roteiros de prova */
export default async function ResumosPage({ searchParams }: PageProps<"/provas/resumos">) {
  const [params, data, notes] = await Promise.all([searchParams, getTutorData(), getNotes()]);
  const tema = typeof params.tema === "string" ? params.tema.slice(0, 120) : undefined;
  return (
    <div className="rise">
      <Link href="/provas" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Provas
      </Link>
      <PageHeader
        icon={NotebookPen}
        title="Resumos e roteiros"
        subtitle="Escreva um tema (ou escolha um material) e a IA cria o resumo, o mapa mental ou o roteiro para a prova."
      />
      <NotesClient materials={data.materials} disciplines={DISCIPLINES.map((d) => d.name)} notes={notes} initialTopic={tema} />
    </div>
  );
}
