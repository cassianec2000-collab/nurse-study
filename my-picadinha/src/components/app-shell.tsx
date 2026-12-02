"use client";
/**
 * Moldura do app: confere o login, leva para o cadastro se faltar o perfil
 * e mostra o menu inferior com as 5 abas.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { PenIcon } from "./logo";
import { cx } from "./ui";

const TABS = [
  { href: "/", label: "Início", emoji: "🏠" },
  { href: "/picadinha", label: "Picadinha", emoji: "💉" },
  { href: "/fotos", label: "Fotos", emoji: "📸" },
  { href: "/evolucao", label: "Evolução", emoji: "📊" },
  { href: "/mais", label: "Mais", emoji: "☰" },
];

export function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="pop flex flex-col items-center gap-3">
        <PenIcon size={84} />
        <p className="font-bold text-muted">Carregando com carinho…</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { status, loaded, data, online, pending, demo } = useStore();
  const router = useRouter();
  const path = usePathname();
  const needsProfile = status === "ready" && loaded && !data.profile?.nickname;

  useEffect(() => {
    if (status === "signed-out") router.replace("/entrar");
    else if (needsProfile) router.replace("/boas-vindas");
  }, [status, needsProfile, router]);

  if (status !== "ready" || !loaded || needsProfile) return <Splash />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      {(!online || demo) && (
        <div className="safe-top sticky top-0 z-30 bg-lilac-soft px-4 py-1.5 text-center text-xs font-bold text-lilac-strong">
          {demo ? "Modo demonstração: os dados ficam só neste celular" : `Sem internet: tudo fica salvo aqui e envio depois 💜${pending ? ` (${pending} na fila)` : ""}`}
        </div>
      )}
      <main className="safe-top flex-1 px-4 pb-28">{children}</main>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur" aria-label="Menu principal">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map((t) => {
            const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={cx("press flex flex-col items-center gap-0.5 pb-1 pt-2 text-[11px] font-bold", active ? "text-lilac-strong" : "text-muted")}
                >
                  <span className={cx("grid h-9 w-12 place-items-center rounded-full text-2xl leading-none transition-colors", active && "bg-lilac-soft")}>{t.emoji}</span>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
