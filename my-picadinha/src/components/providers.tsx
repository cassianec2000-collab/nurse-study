"use client";
import { useEffect, type ReactNode } from "react";
import { StoreProvider } from "@/lib/store";
import { Toaster } from "./ui";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    // "Modo app": guarda o app no celular e recebe notificações
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);
  return (
    <StoreProvider>
      <Toaster />
      {children}
    </StoreProvider>
  );
}
