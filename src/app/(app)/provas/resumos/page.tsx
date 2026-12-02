import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, NotebookPen } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { NotesClient } from "./notes-client";
import { getNotes, getTutorData } from "@/lib/data";

export const metadata: Metadata = { title: "Resumos e mapas" };

/** PROVAS → Resumos e mapas mentais */
export default async function ResumosPage() {
  const [data, notes] = await Promise.all([getTutorData(), getNotes()]);
  return (
    <div className="rise">
      <Link href="/provas" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Provas
      </Link>
      <PageHeader icon={NotebookPen} title="Resumos e mapas" subtitle="Transforme seus materiais em resumos de prova e mapas mentais." />
      <NotesClient materials={data.materials} notes={notes} />
    </div>
  );
}
