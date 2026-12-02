"use client";
/** Peças visuais do app: cartões, botões, campos, folhas que sobem de baixo, avisos. */
import Link from "next/link";
import { isValidElement, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ children, className, tone }: { children: ReactNode; className?: string; tone?: "aqua" | "lilac" | "mint" | "sun" | "peach" | "rose" }) {
  const tones = {
    aqua: "bg-aqua-soft border-transparent",
    lilac: "bg-lilac-soft border-transparent",
    mint: "bg-mint border-transparent",
    sun: "bg-sun border-transparent",
    peach: "bg-peach border-transparent",
    rose: "bg-rose border-transparent",
  };
  return <section className={cx("rounded-3xl border border-line p-4 shadow-soft", tone ? tones[tone] : "bg-surface", className)}>{children}</section>;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "aqua" | "lilac" | "soft" | "ghost" | "danger"; big?: boolean };
export function Button({ variant = "aqua", big, className, ...rest }: BtnProps) {
  const v = {
    aqua: "bg-aqua text-on-accent",
    lilac: "bg-lilac text-on-accent",
    soft: "bg-surface-2 text-ink border border-line",
    ghost: "text-lilac-strong",
    danger: "bg-rose text-rose-strong",
  }[variant];
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "press inline-flex items-center justify-center gap-2 rounded-2xl font-bold disabled:opacity-50",
        big ? "min-h-16 px-6 text-lg" : "min-h-12 px-4 text-base",
        v,
        className,
      )}
    />
  );
}

export function LinkButton({ href, children, variant = "soft", className }: { href: string; children: ReactNode; variant?: "aqua" | "lilac" | "soft"; className?: string }) {
  const v = { aqua: "bg-aqua text-on-accent", lilac: "bg-lilac text-on-accent", soft: "bg-surface-2 text-ink border border-line" }[variant];
  return (
    <Link href={href} className={cx("press inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 font-bold", v, className)}>
      {children}
    </Link>
  );
}

export function PageTitle({ emoji, title, subtitle, action }: { emoji?: string; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3 pt-2">
      <div>
        <h1 className="text-2xl font-extrabold leading-tight">
          {emoji && <span className="mr-1">{emoji}</span>}
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/** Rótulo + campo. Para campos de digitar usa <label>; para grupos de botões, um grupo com nome. */
export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  const single = isValidElement(children) && (children.type === Input || children.type === Select || children.type === TextArea || children.type === "input");
  const inner = (
    <>
      <span className="mb-1 block text-sm font-bold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </>
  );
  return single ? (
    <label className="block">{inner}</label>
  ) : (
    <div className="block" role="group" aria-label={label}>
      {inner}
    </div>
  );
}

const inputCls = "w-full min-h-12 rounded-2xl border border-line bg-surface px-4 text-ink placeholder:text-muted/70 focus:border-lilac outline-none";
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputCls, props.className)} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputCls, "appearance-none", props.className)} />;
}
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cx(inputCls, "py-3", props.className)} />;
}

/** Botões lado a lado para escolher uma opção (grandes, fáceis de tocar) */
export function Choice<T extends string | number | null>({
  options,
  value,
  onChange,
  cols = 3,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  cols?: number;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} role="radiogroup">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "press min-h-12 rounded-2xl border px-2 py-2 text-sm font-bold",
            o.value === value ? "border-lilac bg-lilac-soft text-lilac-strong" : "border-line bg-surface text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="press flex w-full items-center justify-between gap-3 py-2 text-left">
      <span>
        <span className="block font-bold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <span className={cx("relative h-8 w-14 shrink-0 rounded-full transition-colors", checked ? "bg-aqua" : "bg-line")}>
        <span className={cx("absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all", checked ? "left-7" : "left-1")} />
      </span>
    </button>
  );
}

/** Folha que sobe de baixo (fácil de usar com uma mão só) */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet safe-bottom max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-bg px-4 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} className="press grid h-10 w-10 place-items-center rounded-full bg-surface-2 text-lg" aria-label="Fechar">
            ✕
          </button>
        </div>
        <div className="pb-4">{children}</div>
      </div>
    </div>
  );
}

export function Notice({ children, tone = "lilac" }: { children: ReactNode; tone?: "lilac" | "sun" | "rose" | "aqua" | "mint" }) {
  const t = { lilac: "bg-lilac-soft text-lilac-strong", sun: "bg-sun text-sun-strong", rose: "bg-rose text-rose-strong", aqua: "bg-aqua-soft text-aqua-strong", mint: "bg-mint text-mint-strong" }[tone];
  return <div className={cx("rounded-2xl px-4 py-3 text-sm font-semibold", t)}>{children}</div>;
}

export function Empty({ emoji, text, children }: { emoji: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-line px-6 py-8 text-center">
      <span className="text-4xl">{emoji}</span>
      <p className="text-muted">{text}</p>
      {children}
    </div>
  );
}

/** Mensagem rápida que some sozinha ("Registrado! 💜") */
let pushToast: ((t: string) => void) | null = null;
export function toast(text: string) {
  pushToast?.(text);
}
export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    pushToast = (t) => {
      setMsg(t);
      clearTimeout(timer);
      timer = setTimeout(() => setMsg(null), 2600);
    };
    return () => {
      pushToast = null;
      clearTimeout(timer);
    };
  }, []);
  if (!msg) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div role="status" className="pop rounded-2xl bg-ink px-5 py-3 font-bold text-bg shadow-soft">
        {msg}
      </div>
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface-2 p-3">
      <div className="text-xs font-bold uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-0.5 text-xl font-extrabold tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}

export const MEDICAL_NOTE = "Siga sempre a orientação do seu médico 💜";
