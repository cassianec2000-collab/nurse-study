"use client";

/**
 * Botão de modo claro / modo escuro.
 * A escolha fica guardada no navegador (localStorage) e é aplicada
 * antes da página aparecer, pelo script em src/app/layout.tsx.
 */
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lê o tema aplicado pelo script inicial
    setTheme(current === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {}
    setTheme(next);
  }

  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surface-2"
      aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
    >
      {isDark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
      {withLabel && <span>{isDark ? "Modo claro" : "Modo escuro"}</span>}
    </button>
  );
}
