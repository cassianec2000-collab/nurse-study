/**
 * ABA 3 — MATERIAIS
 * Envio de arquivos, organização por disciplina e lista dos materiais.
 * (Etapa 1: visual com dados de exemplo. O envio real chega na Etapa 3.)
 */
import type { Metadata } from "next";
import { BookOpenText, Camera, CircleAlert, FileText, Image as ImageIcon, LoaderCircle, Presentation, Search, Sparkles, Upload } from "lucide-react";
import { Card, IconBadge, PageHeader, Pill, SectionTitle, Skeleton, btn } from "@/components/ui";
import { DISCIPLINES, MATERIALS, type Material } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Materiais" };

const KIND_ICON = { pdf: FileText, foto: ImageIcon, slides: Presentation, texto: BookOpenText };
const KIND_TONE = { pdf: "pink", foto: "teal", slides: "amber", texto: "primary" } as const;

function StatusBadge({ status }: { status: Material["status"] }) {
  if (status === "pronto") return <Pill tone="teal">Pronto para estudar</Pill>;
  if (status === "lendo")
    return (
      <Pill tone="amber">
        <LoaderCircle size={13} className="animate-spin" aria-hidden /> Lendo a imagem…
      </Pill>
    );
  return (
    <Pill tone="pink">
      <CircleAlert size={13} aria-hidden /> Não consegui ler
    </Pill>
  );
}

export default function MateriaisPage() {
  return (
    <div className="rise">
      <PageHeader icon={BookOpenText} title="Materiais" subtitle="Seus PDFs, fotos do caderno, slides e textos, todos organizados." />

      {/* Área de envio */}
      <Card className="border-2 border-dashed border-primary/40 bg-primary-soft/40 text-center">
        <div className="flex flex-col items-center gap-3 py-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-surface text-primary-text shadow-soft">
            <Upload size={30} aria-hidden />
          </span>
          <div>
            <p className="font-display text-xl font-semibold">Arraste seus arquivos para cá</p>
            <p className="text-muted">PDF, foto, slides (PPTX) ou texto. Eu leio até PDF escaneado e foto de caderno.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={btn.primary}>
              <Upload size={18} aria-hidden /> Escolher arquivos
            </button>
            <button type="button" className={btn.ghost}>
              <Camera size={18} aria-hidden /> Tirar foto
            </button>
          </div>
        </div>
      </Card>

      {/* Busca */}
      <div className="relative mt-5">
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <label htmlFor="busca" className="sr-only">
          Buscar nos materiais
        </label>
        <input
          id="busca"
          placeholder="Buscar em todos os materiais (ex.: “insulina”)"
          className="min-h-13 w-full rounded-2xl border border-line bg-surface py-3.5 pl-12 pr-4 shadow-soft outline-none focus:border-primary"
        />
      </div>

      {/* Recentes */}
      <SectionTitle>Recentes</SectionTitle>
      <ul className="space-y-3">
        {MATERIALS.map((m) => (
          <li key={m.id}>
            <Card as="div" className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-3">
                <IconBadge icon={KIND_ICON[m.kind]} tone={KIND_TONE[m.kind]} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.title}</p>
                  <p className="text-sm text-muted">
                    {m.discipline} · {m.topic} · {m.pages} {m.kind === "foto" ? "fotos" : "páginas"} · {m.addedAt}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <StatusBadge status={m.status} />
                {m.status === "pronto" && (
                  <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary-soft px-3 text-sm font-semibold text-primary-text">
                    <Sparkles size={15} aria-hidden /> Estudar só este
                  </button>
                )}
                {m.status === "erro" && (
                  <button type="button" className="inline-flex min-h-10 items-center rounded-xl border border-line px-3 text-sm font-semibold">
                    Tentar de novo
                  </button>
                )}
              </div>
            </Card>
          </li>
        ))}
        {/* Exemplo do estado "carregando" */}
        <li aria-label="Carregando mais materiais">
          <Card as="div" className="flex items-center gap-3 p-4">
            <Skeleton className="h-11 w-11" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </Card>
        </li>
      </ul>

      {/* Disciplinas */}
      <SectionTitle>Por disciplina</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {DISCIPLINES.map((d) => (
          <li key={d.slug}>
            <button
              type="button"
              className="flex h-full w-full flex-col items-start gap-3 rounded-3xl border border-line bg-surface p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40"
            >
              <IconBadge icon={d.icon} tone={d.tone} />
              <span>
                <span className="block font-semibold leading-tight">{d.name}</span>
                <span className="text-sm text-muted">{d.files} materiais</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
