/**
 * Peças visuais reutilizadas em todas as telas (cartões, botões, selos...).
 * Usar sempre estas peças garante que o app inteiro tenha o mesmo visual.
 */
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ShieldAlert } from "lucide-react";
import { useId } from "react";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Cartão branco (ou roxo escuro no modo escuro) com cantos arredondados e sombra suave */
export function Card({
  children,
  className,
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "li";
}) {
  return (
    <Tag className={cx("rounded-3xl border border-line bg-surface p-5 shadow-soft", className)}>
      {children}
    </Tag>
  );
}

/** Cores de destaque usadas em ícones e selos */
export type Tone = "primary" | "pink" | "teal" | "amber";

const toneClasses: Record<Tone, string> = {
  primary: "bg-primary-soft text-primary-text",
  pink: "bg-pink text-pink-strong",
  teal: "bg-teal text-teal-strong",
  amber: "bg-amber text-amber-strong",
};

/** Ícone dentro de um quadradinho colorido */
export function IconBadge({
  icon: Icon,
  tone = "primary",
  size = "md",
}: {
  icon: LucideIcon;
  tone?: Tone;
  size?: "sm" | "md" | "lg";
}) {
  const box = { sm: "h-9 w-9 rounded-xl", md: "h-11 w-11 rounded-2xl", lg: "h-14 w-14 rounded-2xl" }[size];
  const ico = { sm: 18, md: 22, lg: 28 }[size];
  return (
    <span className={cx("inline-flex shrink-0 items-center justify-center", box, toneClasses[tone])} aria-hidden>
      <Icon size={ico} strokeWidth={2} />
    </span>
  );
}

/** Selo pequeno de texto (ex.: "Novo", "Do seu material") */
export function Pill({ children, tone = "primary", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Classes de botão. Use em <button> ou <Link>. */
export const btn = {
  primary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-5 font-semibold text-on-primary shadow-soft transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50",
  soft:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary-soft px-5 font-semibold text-primary-text transition hover:brightness-105 active:scale-[0.98]",
  ghost:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 font-medium text-ink transition hover:bg-surface-2 active:scale-[0.98]",
};

/** Título de cada página */
export function PageHeader({ title, subtitle, icon, tone = "primary" }: { title: string; subtitle?: string; icon?: LucideIcon; tone?: Tone }) {
  return (
    <header className="mb-6 flex items-center gap-3 sm:gap-4">
      {icon && <IconBadge icon={icon} tone={tone} size="lg" />}
      <div>
        <h1 className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-ink sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
    </header>
  );
}

/** Título de uma seção dentro da página */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-end justify-between gap-3">
      <h2 className="font-display text-xl font-semibold text-ink">{children}</h2>
      {action}
    </div>
  );
}

/** Barra de progresso horizontal */
export function ProgressBar({ value, tone = "primary", label }: { value: number; tone?: Tone; label: string }) {
  const fill = { primary: "bg-primary", pink: "bg-pink-strong", teal: "bg-teal-strong", amber: "bg-amber-strong" }[tone];
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cx("h-full rounded-full transition-all", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Anel de progresso (meta do dia) */
export function ProgressRing({ value, size = 120, children }: { value: number; size?: number; children?: ReactNode }) {
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const gradId = `ring-${useId().replace(/:/g, "")}`;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-2)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          className="transition-[stroke-dashoffset] duration-700"
        />
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9b7cf0" />
            <stop offset="1" stopColor="#e27fae" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Aviso obrigatório: ferramenta de estudo */
export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      className={cx(
        "flex items-start gap-2 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-sm text-muted",
        className,
      )}
    >
      <ShieldAlert size={18} className="mt-0.5 shrink-0 text-primary-text" aria-hidden />
      <span>
        <strong className="font-semibold text-ink">Ferramenta de estudo.</strong> Não substitui professores, preceptores
        nem os protocolos do seu local de estágio. Nunca use para orientar o cuidado de pacientes reais.
      </span>
    </p>
  );
}

/** Bloco "carregando" bonito, para usar enquanto os dados chegam */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("shimmer relative overflow-hidden rounded-2xl bg-surface-2", className)} aria-hidden />;
}

/** Mensagem de erro gentil */
export function ErrorNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl border border-pink-strong/30 bg-pink px-4 py-3 text-sm">
      <p className="font-semibold text-pink-strong">{title}</p>
      <p className="mt-0.5 text-ink/80">{children}</p>
    </div>
  );
}

/** Selo "Prévia": marca partes que ainda usam dados de exemplo */
export function PreviewPill({ when }: { when: string }) {
  return (
    <Pill tone="amber" className="whitespace-nowrap">
      Prévia · {when}
    </Pill>
  );
}
