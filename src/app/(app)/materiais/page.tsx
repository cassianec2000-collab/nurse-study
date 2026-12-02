/**
 * ABA 3 — MATERIAIS
 * Envio de arquivos (com leitura e OCR), busca no texto e organização por disciplina.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenText, FileText, FolderOpen, Image as ImageIcon, Presentation, ScanText, Search, X } from "lucide-react";
import { Card, IconBadge, PageHeader, Pill, SectionTitle, cx } from "@/components/ui";
import { MaterialUploader } from "@/components/material-uploader";
import { DISCIPLINES } from "@/lib/sample-data";
import { getMaterialStats, getViewer, listMaterials, type MaterialRow } from "@/lib/data";
import { formatBytes } from "@/lib/materials/rules";

export const metadata: Metadata = { title: "Materiais" };

const KIND_ICON = { pdf: FileText, foto: ImageIcon, slides: Presentation, documento: BookOpenText, texto: BookOpenText };
const KIND_TONE = { pdf: "pink", foto: "teal", slides: "amber", documento: "primary", texto: "primary" } as const;
const KIND_UNIT = { pdf: "páginas", foto: "foto", slides: "slides", documento: "documento", texto: "texto" };

function when(iso: string) {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 30) return `há ${days} dias`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

function MaterialItem({ m }: { m: MaterialRow }) {
  return (
    <Link href={`/materiais/${m.id}`} className="block">
      <Card as="div" className="flex flex-col gap-3 p-4 transition hover:border-primary/40 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <IconBadge icon={KIND_ICON[m.kind]} tone={KIND_TONE[m.kind]} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{m.title}</p>
            <p className="text-sm text-muted">
              {m.discipline}
              {m.topic && ` · ${m.topic}`} · {m.kind === "pdf" || m.kind === "slides" ? `${m.page_count} ${KIND_UNIT[m.kind]}` : KIND_UNIT[m.kind]} · {when(m.created_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {m.ocr_pages > 0 && (
            <Pill tone="primary">
              <ScanText size={13} aria-hidden /> OCR
            </Pill>
          )}
          {m.text_chars > 0 ? <Pill tone="teal">Pronto para estudar</Pill> : <Pill tone="pink">Sem texto legível</Pill>}
        </div>
      </Card>
    </Link>
  );
}

export default async function MateriaisPage({ searchParams }: PageProps<"/materiais">) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  const q = first(params.q)?.slice(0, 100);
  const slug = first(params.disciplina);
  const current = DISCIPLINES.find((d) => d.slug === slug);

  const [viewer, stats, materials] = await Promise.all([
    getViewer(),
    getMaterialStats(),
    listMaterials({ discipline: current?.name, q }),
  ]);
  const filtering = Boolean(q || current);

  return (
    <div className="rise">
      <PageHeader icon={BookOpenText} title="Materiais" subtitle="Seus PDFs, fotos do caderno, slides e textos, todos organizados." />

      <MaterialUploader demo={viewer.demo} usedBytes={stats.usedBytes} defaultDiscipline={current?.name} />

      {/* Busca */}
      <form action="/materiais" className="relative mt-5" role="search">
        {current && <input type="hidden" name="disciplina" value={current.slug} />}
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <label htmlFor="busca" className="sr-only">
          Buscar nos materiais
        </label>
        <input
          id="busca"
          name="q"
          defaultValue={q}
          placeholder="Buscar dentro dos materiais (ex.: “insulina”)"
          className="min-h-13 w-full rounded-2xl border border-line bg-surface py-3.5 pl-12 pr-28 shadow-soft outline-none focus:border-primary"
        />
        <button type="submit" className="absolute right-2 top-1/2 min-h-10 -translate-y-1/2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary">
          Buscar
        </button>
      </form>

      {/* Lista */}
      <SectionTitle
        action={
          filtering && (
            <Link href="/materiais" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
              <X size={16} aria-hidden /> Limpar filtro
            </Link>
          )
        }
      >
        {current ? current.name : q ? `Resultados para “${q}”` : "Recentes"}
      </SectionTitle>

      {materials.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 py-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-muted">
            <FolderOpen size={28} aria-hidden />
          </span>
          <p className="font-semibold">{filtering ? "Nada encontrado por aqui" : "Nenhum material ainda"}</p>
          <p className="max-w-sm text-sm text-muted">
            {filtering ? "Tente outra palavra ou outra disciplina." : "Envie seu primeiro PDF ou foto do caderno ali em cima. Eu leio e organizo para você. 💜"}
          </p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {materials.map((m) => (
            <li key={m.id}>
              <MaterialItem m={m} />
            </li>
          ))}
        </ul>
      )}

      {/* Disciplinas */}
      <SectionTitle action={<span className="text-sm text-muted">{formatBytes(stats.usedBytes)} usados</span>}>Por disciplina</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {DISCIPLINES.map((d) => {
          const count = stats.byDiscipline[d.name] ?? 0;
          const active = current?.slug === d.slug;
          return (
            <li key={d.slug}>
              <Link
                href={active ? "/materiais" : `/materiais?disciplina=${d.slug}`}
                aria-current={active ? "true" : undefined}
                className={cx(
                  "flex h-full w-full flex-col items-start gap-3 rounded-3xl border bg-surface p-4 text-left shadow-soft transition hover:-translate-y-0.5",
                  active ? "border-primary ring-2 ring-primary/30" : "border-line hover:border-primary/40",
                )}
              >
                <IconBadge icon={d.icon} tone={d.tone} />
                <span>
                  <span className="block font-semibold leading-tight">{d.name}</span>
                  <span className="text-sm text-muted">
                    {count} {count === 1 ? "material" : "materiais"}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
