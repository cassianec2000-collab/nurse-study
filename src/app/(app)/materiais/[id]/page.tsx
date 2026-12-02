/**
 * Página de UM material: texto lido, abrir o original, editar e estudar com o tutor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Layers, Mic, ScanText } from "lucide-react";
import { Card, Pill, PreviewPill, btn } from "@/components/ui";
import { MaterialEditForm } from "@/components/material-edit";
import { getMaterial } from "@/lib/data";
import { DISCIPLINES } from "@/lib/sample-data";
import { formatBytes } from "@/lib/materials/rules";

export const metadata: Metadata = { title: "Material" };

const PREVIEW_CHARS = 6000;

export default async function MaterialPage({ params }: PageProps<"/materiais/[id]">) {
  const { id } = await params;
  const m = await getMaterial(id);
  if (!m) notFound();
  const slug = DISCIPLINES.find((d) => d.name === m.discipline)?.slug;
  const long = m.text_content.length > PREVIEW_CHARS;

  return (
    <div className="rise">
      <Link href="/materiais" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Materiais
      </Link>
      <h1 className="font-display text-3xl font-semibold tracking-tight">{m.title}</h1>
      <div className="mt-2 flex flex-wrap gap-2">
        <Pill tone="primary">{m.discipline}</Pill>
        {m.topic && <Pill tone="teal">{m.topic}</Pill>}
        <Pill tone="amber">{formatBytes(m.size_bytes)}</Pill>
        {m.ocr_pages > 0 && (
          <Pill tone="pink">
            <ScanText size={13} aria-hidden /> {m.ocr_pages} {m.ocr_pages === 1 ? "página lida" : "páginas lidas"} com OCR
          </Pill>
        )}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Texto que eu li</h2>
            <span className="text-sm text-muted">{m.text_chars.toLocaleString("pt-BR")} caracteres</span>
          </div>
          {m.text_chars === 0 ? (
            <p className="rounded-2xl bg-pink p-4 text-sm text-ink/80">
              Não encontrei texto legível neste arquivo. Se for uma foto, tente outra com boa luz, sem sombra e com a folha reta.
            </p>
          ) : (
            <>
              <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-2xl bg-surface-2 p-4 font-sans text-sm leading-relaxed">
                {m.text_content.slice(0, PREVIEW_CHARS)}
                {long && "\n\n…"}
              </pre>
              {long && <p className="mt-2 text-xs text-muted">Mostrando o começo. O tutor usa o texto inteiro.</p>}
            </>
          )}
          {m.ocr_pages > 0 && (
            <p className="mt-3 text-xs text-muted">
              Texto lido por OCR pode ter pequenos erros. Na dúvida, confira no arquivo original.
            </p>
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">Estudar com o tutor</h2>
              <PreviewPill when="Etapa 4" />
            </div>
            <div className="grid gap-2">
              <Link href={`/tutor?material=${m.id}`} className={btn.primary}>
                <Mic size={18} aria-hidden /> Estudar só este
              </Link>
              <Link href={`/tutor?disciplina=${slug ?? ""}`} className={btn.soft}>
                <Layers size={18} aria-hidden /> Misturar {m.discipline}
              </Link>
            </div>
          </Card>
          {m.storage_path && (
            <a href={`/materiais/${m.id}/arquivo`} target="_blank" rel="noopener" className={btn.ghost + " w-full"}>
              <ExternalLink size={18} aria-hidden /> Abrir arquivo original
            </a>
          )}
          <Card>
            <h2 className="mb-3 font-semibold">Organizar</h2>
            <MaterialEditForm id={m.id} title={m.title} discipline={m.discipline} topic={m.topic} />
          </Card>
        </div>
      </div>
    </div>
  );
}
