import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { FlashcardsClient } from "./flashcards-client";
import { getFlashcardStats, getTutorData } from "@/lib/data";
import { DISCIPLINES } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Flashcards" };

/** PROVAS → Flashcards com repetição espaçada */
export default async function FlashcardsPage() {
  const [stats, data] = await Promise.all([getFlashcardStats(), getTutorData()]);
  return (
    <div className="rise">
      <Link href="/provas" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Provas
      </Link>
      <PageHeader icon={Layers} tone="teal" title="Flashcards" subtitle={`Repetição espaçada: ${stats.total} cartões no total. O app escolhe os de hoje.`} />
      <FlashcardsClient due={stats.due} materials={data.materials} disciplines={DISCIPLINES.map((d) => d.name)} />
    </div>
  );
}
