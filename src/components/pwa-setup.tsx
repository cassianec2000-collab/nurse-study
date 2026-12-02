"use client";
/**
 * Liga o "modo app" (PWA): registra o service worker e guarda o convite de instalação
 * do Android/Chrome para o botão "Instalar app" usar depois.
 */
import { useEffect } from "react";

export type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

declare global {
  interface Window {
    __nsInstallPrompt?: InstallPromptEvent | null;
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    window.__nsInstallPrompt = e as InstallPromptEvent;
    window.dispatchEvent(new Event("ns-install-ready"));
  });
  window.addEventListener("appinstalled", () => {
    window.__nsInstallPrompt = null;
    window.dispatchEvent(new Event("ns-installed"));
  });
}

export function PwaSetup() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
