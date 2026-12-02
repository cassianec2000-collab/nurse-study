"use client";
/** Tela de PIN / Face ID antes de abrir as fotos. */
import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { biometricEnabled, isUnlocked, keepUnlocked, checkPin, unlockWithBiometric } from "@/lib/trava";
import { cx } from "./ui";

export function PinPad({ title, subtitle, onDone, error }: { title: string; subtitle?: string; onDone: (pin: string) => void; error?: string | null }) {
  const [pin, setPin] = useState("");
  const press = (d: string) => {
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => {
        onDone(next);
        setPin("");
      }, 120);
    }
  };
  return (
    <div className="flex flex-col items-center gap-4 py-4">
      <span className="text-5xl">🔒</span>
      <h2 className="text-xl font-extrabold">{title}</h2>
      {subtitle && <p className="-mt-2 text-center text-muted">{subtitle}</p>}
      <div className="flex gap-3" aria-label={`${pin.length} de 4 números digitados`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cx("h-4 w-4 rounded-full border-2 border-lilac", i < pin.length && "bg-lilac")} />
        ))}
      </div>
      {error && <p className="font-bold text-rose-strong">{error}</p>}
      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((d, i) =>
          d === "" ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => (d === "⌫" ? setPin(pin.slice(0, -1)) : press(d))}
              className="press grid h-16 w-16 place-items-center rounded-full bg-surface-2 text-2xl font-extrabold"
              aria-label={d === "⌫" ? "Apagar" : d}
            >
              {d}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

export function PhotoLock({ children }: { children: ReactNode }) {
  const { userId } = useStore();
  const [open, setOpen] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ok = isUnlocked(userId);
    setOpen(ok); // eslint-disable-line react-hooks/set-state-in-effect -- a trava só existe no navegador
    if (!ok && biometricEnabled(userId)) void unlockWithBiometric(userId).then((r) => r && setOpen(true));
  }, [userId]);

  // enquanto ela mexe na aba, a trava fica aberta
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => keepUnlocked(userId), 30_000);
    return () => clearInterval(t);
  }, [open, userId]);

  if (open === null) return null;
  if (open) return <>{children}</>;
  return (
    <div className="fade-in">
      <PinPad
        title="Suas fotos estão protegidas"
        subtitle="Digite seu PIN para abrir 💜"
        error={error}
        onDone={async (pin) => {
          if (await checkPin(userId, pin)) setOpen(true);
          else setError("PIN não confere. Tenta de novo?");
        }}
      />
      {biometricEnabled(userId) && (
        <button type="button" onClick={() => unlockWithBiometric(userId).then((r) => r && setOpen(true))} className="press mx-auto block rounded-2xl bg-lilac-soft px-5 py-3 font-bold text-lilac-strong">
          Usar Face ID / digital
        </button>
      )}
      <p className="mt-6 text-center text-sm text-muted">Esqueceu o PIN? Saia da conta e entre de novo: a trava é removida deste celular.</p>
    </div>
  );
}
