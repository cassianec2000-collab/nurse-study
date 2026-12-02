"use client";

/**
 * "Moldura" do app:
 * - Computador: menu lateral fixo à esquerda.
 * - Celular: barra superior com logo e barra inferior com as abas principais.
 *   O microfone (Tutor de Voz) fica destacado no meio da barra.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Ellipsis, MessageCircleHeart, X } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { InstallButton } from "./install-app";
import { cx } from "./ui";
import { MOBILE_PRIMARY, NAV_ITEMS, isActive } from "@/lib/navigation";

export type ShellUser = { name: string; semester: number | null; demo: boolean };

export function AppShell({ children, user }: { children: ReactNode; user: ShellUser }) {
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";
  const subtitle = (user.semester ? `${user.semester}º semestre` : "Minha conta") + (user.demo ? " · exemplo" : "");
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  // Fecha o menu "Mais" ao trocar de página
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reação à navegação
    setMoreOpen(false);
  }, [pathname]);

  const primary = MOBILE_PRIMARY.map((h) => NAV_ITEMS.find((i) => i.href === h)!);
  const secondary = NAV_ITEMS.filter((i) => !MOBILE_PRIMARY.includes(i.href));
  const secondaryActive = secondary.some((i) => isActive(i.href, pathname));

  return (
    <div className="min-h-dvh lg:flex">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-surface focus:p-3"
      >
        Pular para o conteúdo
      </a>

      {/* ---------- Menu lateral (computador) ---------- */}
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r border-line bg-surface/70 px-5 py-6 backdrop-blur lg:flex">
        <Link href="/" aria-label="Nurse Study, início">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="mt-8 flex-1">
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon, description }) => {
              const active = isActive(href, pathname);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition",
                      active ? "bg-primary-soft text-primary-text" : "text-muted hover:bg-surface-2 hover:text-ink",
                    )}
                  >
                    <span
                      className={cx(
                        "flex h-10 w-10 items-center justify-center rounded-xl transition",
                        active ? "bg-primary text-on-primary shadow-soft" : "bg-surface-2 group-hover:bg-primary-soft",
                      )}
                    >
                      <Icon size={20} aria-hidden />
                    </span>
                    <span>
                      <span className="block font-semibold">{label}</span>
                      <span className="block text-xs opacity-80">{description}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="space-y-3">
          <InstallButton />
          <ThemeToggle withLabel />
          <Link
            href="/conta"
            aria-current={pathname === "/conta" ? "page" : undefined}
            className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 transition hover:bg-primary-soft"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink font-semibold text-pink-strong">
              {initial}
            </span>
            <span className="min-w-0 text-sm">
              <span className="block truncate font-semibold text-ink">{user.name}</span>
              <span className="block text-muted">{subtitle}</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* ---------- Conteúdo ---------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior (celular) */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-2 backdrop-blur lg:hidden" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
          <Link href="/" aria-label="Nurse Study, início">
            <Logo compact />
          </Link>
          <ThemeToggle />
        </header>

        {user.demo && (
          <p className="border-b border-line bg-amber px-4 py-2 text-center text-sm font-medium text-amber-strong">
            Modo demonstração: dados de exemplo. Nada é salvo até o login ser ligado.
          </p>
        )}
        <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-36 pt-6 sm:px-8 lg:px-10 lg:pb-12 lg:pt-10">
          {children}
        </main>
      </div>

      {/* ---------- Barra inferior (celular) ---------- */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 items-end px-2">
          {primary.map(({ href, label, icon: Icon }) => {
            const active = isActive(href, pathname);
            if (href === "/tutor") {
              return (
                <li key={href} className="flex justify-center">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    aria-label="Tutor IA"
                    className="-mt-5 mb-1 flex flex-col items-center gap-0.5"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#9b7cf0] to-[#e27fae] text-white shadow-soft ring-4 ring-surface">
                      <MessageCircleHeart size={26} aria-hidden />
                    </span>
                    <span className={cx("text-[0.7rem] font-semibold", active ? "text-primary-text" : "text-muted")}>
                      Tutor
                    </span>
                  </Link>
                </li>
              );
            }
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-semibold",
                    active ? "text-primary-text" : "text-muted",
                  )}
                >
                  <span className={cx("rounded-full px-4 py-1 transition", active && "bg-primary-soft")}>
                    <Icon size={22} aria-hidden />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              className={cx(
                "flex min-h-16 w-full flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold",
                secondaryActive ? "text-primary-text" : "text-muted",
              )}
            >
              <span className={cx("rounded-full px-4 py-1", secondaryActive && "bg-primary-soft")}>
                <Ellipsis size={22} aria-hidden />
              </span>
              Mais
            </button>
          </li>
        </ul>
      </nav>

      {/* ---------- Gaveta "Mais" (celular) ---------- */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mais abas">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Fechar"
            onClick={() => setMoreOpen(false)}
          />
          <div className="rise absolute inset-x-0 bottom-0 rounded-t-[2rem] bg-surface p-5 pb-8 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg font-semibold">Mais</p>
              <button type="button" onClick={() => setMoreOpen(false)} className="rounded-full p-2 hover:bg-surface-2" aria-label="Fechar">
                <X size={22} />
              </button>
            </div>
            <ul className="grid gap-2">
              {secondary.map(({ href, label, icon: Icon, description }) => (
                <li key={href}>
                  <Link href={href} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary-text">
                      <Icon size={22} aria-hidden />
                    </span>
                    <span>
                      <span className="block font-semibold">{label}</span>
                      <span className="block text-sm text-muted">{description}</span>
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/conta" className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink font-semibold text-pink-strong">{initial}</span>
                  <span>
                    <span className="block font-semibold">Minha conta</span>
                    <span className="block text-sm text-muted">Perfil, privacidade e sair</span>
                  </span>
                </Link>
              </li>
            </ul>
            <InstallButton className="mt-3" />
          </div>
        </div>
      )}
    </div>
  );
}
