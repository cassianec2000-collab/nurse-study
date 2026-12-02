"use client";
/**
 * "INSTALAR APP" — coloca o Nurse Study na tela inicial do celular, como um aplicativo.
 * - Android/Chrome/Edge: abre o convite de instalação do próprio celular.
 * - iPhone/iPad: mostra o passo a passo (Compartilhar → Adicionar à Tela de Início).
 */
import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { btn, cx } from "./ui";
import { LogoMark } from "./logo";

type Mode = "carregando" | "instalado" | "convite" | "ios" | "manual";

function detect(): Mode {
  if (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone) return "instalado";
  if (window.__nsInstallPrompt) return "convite";
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return iOS ? "ios" : "manual";
}

function useInstallMode() {
  const [mode, setMode] = useState<Mode>("carregando");
  useEffect(() => {
    const update = () => setMode(detect());
    update();
    window.addEventListener("ns-install-ready", update);
    window.addEventListener("ns-installed", update);
    return () => {
      window.removeEventListener("ns-install-ready", update);
      window.removeEventListener("ns-installed", update);
    };
  }, []);
  return mode;
}

async function promptInstall() {
  const p = window.__nsInstallPrompt;
  if (!p) return;
  await p.prompt();
  await p.userChoice.catch(() => null);
  window.__nsInstallPrompt = null;
  window.dispatchEvent(new Event("ns-install-ready"));
}

function Steps({ mode }: { mode: "ios" | "manual" }) {
  return mode === "ios" ? (
    <ol className="mt-3 space-y-2 text-sm">
      <li className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary-text">1</span>
        Toque em <Share size={18} className="text-primary-text" aria-label="Compartilhar" /> <strong>Compartilhar</strong> (na barra do Safari)
      </li>
      <li className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary-text">2</span>
        Escolha <SquarePlus size={18} className="text-primary-text" aria-hidden /> <strong>Adicionar à Tela de Início</strong>
      </li>
      <li className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary-text">3</span>
        Toque em <strong>Adicionar</strong>. Pronto! 💜
      </li>
    </ol>
  ) : (
    <ol className="mt-3 space-y-2 text-sm">
      <li className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary-text">1</span>
        Abra o menu do navegador (os <strong>três pontinhos ⋮</strong>)
      </li>
      <li className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary-text">2</span>
        Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>
      </li>
    </ol>
  );
}

/** Cartão grande no Início (some quando o app já está instalado ou se a pessoa fechar) */
export function InstallCard() {
  const mode = useInstallMode();
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência guardada no navegador
      setHidden(localStorage.getItem("ns-install-dismissed") === "1");
    } catch {
      setHidden(false);
    }
  }, []);
  if (hidden || mode === "carregando" || mode === "instalado") return null;

  return (
    <section className="rise relative mt-5 rounded-3xl border border-line bg-gradient-to-br from-surface to-primary-soft/60 p-5 shadow-soft">
      <button
        type="button"
        onClick={() => {
          setHidden(true);
          try {
            localStorage.setItem("ns-install-dismissed", "1");
          } catch {}
        }}
        className="absolute right-3 top-3 rounded-full p-2 text-muted hover:bg-surface-2"
        aria-label="Fechar"
      >
        <X size={18} />
      </button>
      <div className="flex items-start gap-4 pr-8">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface shadow-soft">
          <LogoMark size={38} />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold">Instale o Nurse Study no seu celular</h2>
          <p className="text-muted">Abra direto da tela inicial, em tela cheia, como um aplicativo. Não ocupa quase nada de espaço.</p>
          {mode === "convite" ? (
            <button type="button" onClick={promptInstall} className={cx(btn.primary, "mt-3")}>
              <Download size={18} aria-hidden /> Instalar app
            </button>
          ) : (
            <Steps mode={mode} />
          )}
        </div>
      </div>
    </section>
  );
}

/** Botão pequeno (menu lateral, "Mais" e Minha conta) */
export function InstallButton({ className }: { className?: string }) {
  const mode = useInstallMode();
  const [open, setOpen] = useState(false);
  if (mode === "carregando" || mode === "instalado") return null;
  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => (mode === "convite" ? promptInstall() : setOpen((o) => !o))}
        aria-expanded={mode === "convite" ? undefined : open}
        className={cx(btn.soft, "w-full")}
      >
        <Download size={18} aria-hidden /> Instalar app
      </button>
      {open && mode !== "convite" && (
        <div className="mt-2 rounded-2xl bg-surface-2 p-3">
          <Steps mode={mode} />
        </div>
      )}
    </div>
  );
}
