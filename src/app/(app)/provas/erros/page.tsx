import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Repeat } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { ErrorsClient } from "./errors-client";
import { getWrongAttempts } from "@/lib/data";

export const metadata: Metadata = { title: "Banco de erros" };

/** PROVAS → Banco de erros */
export default async function ErrosPage() {
  const attempts = await getWrongAttempts();
  return (
    <div className="rise">
      <Link href="/provas" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Provas
      </Link>
      <PageHeader icon={Repeat} tone="pink" title="Banco de erros" subtitle="Refaça o que errou. Quando aprender, tire da lista." />
      <ErrorsClient attempts={attempts} />
    </div>
  );
}
