"use client";
/**
 * Câmera com silhueta-guia (frente, lado, costas) para tirar as fotos sempre na mesma posição.
 * A foto sai recortada no formato retrato 3:4, igual ao quadro da guia.
 */
import { useEffect, useRef, useState } from "react";
import type { Angulo } from "@/lib/types";
import { Button, cx } from "./ui";

export function Silhouette({ angle, className }: { angle: Angulo; className?: string }) {
  const stroke = { fill: "none", stroke: "white", strokeWidth: 3, strokeDasharray: "8 6", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 300 400" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {angle === "lado" ? (
        <g {...stroke}>
          <ellipse cx="150" cy="52" rx="26" ry="30" />
          <path d="M146 82 l-2 16 q-22 6 -24 40 l2 70 q2 20 14 26 l-6 82 q-2 30 4 60 h22 q4 -30 4 -60 l4 -70 q4 -40 6 -60 q22 -14 12 -60 q-6 -26 -24 -30 l-2 -14" />
          <path d="M140 106 q-8 40 -2 96" />
        </g>
      ) : (
        <g {...stroke}>
          <ellipse cx="150" cy="52" rx="28" ry="32" />
          <path d="M138 84 v12 q-34 4 -46 22 q-10 30 -14 84 q-2 14 6 16 q8 0 10 -14 l10 -66 l4 70 q-8 30 -6 54 l8 100 h26 l10 -110 h8 l10 110 h26 l8 -100 q2 -24 -6 -54 l4 -70 l10 66 q2 14 10 14 q8 -2 6 -16 q-4 -54 -14 -84 q-12 -18 -46 -22 v-12" />
          {angle === "costas" && <path d="M150 104 v90" />}
        </g>
      )}
      <line x1="20" y1="392" x2="280" y2="392" stroke="white" strokeWidth="2" opacity="0.5" />
    </svg>
  );
}

export function Camera({ angle, onShot, onClose }: { angle: Angulo; onShot: (b: Blob, usedGuide: boolean) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState<0 | 3 | 10>(3);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play();
        }
        setError(null);
      })
      .catch(() => setError("Não consegui abrir a câmera. Confira a permissão nas configurações do celular, ou escolha da galeria."));
    if (!navigator.mediaDevices) setError("Este navegador não abre a câmera aqui. Escolha a foto da galeria 💜"); // eslint-disable-line react-hooks/set-state-in-effect -- aviso único
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const ratio = 3 / 4;
    let sw = v.videoWidth;
    let sh = sw / ratio;
    if (sh > v.videoHeight) {
      sh = v.videoHeight;
      sw = sh * ratio;
    }
    const c = document.createElement("canvas");
    c.width = Math.round(sw);
    c.height = Math.round(sh);
    const ctx = c.getContext("2d")!;
    if (facing === "user") {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1); // a câmera da frente aparece espelhada; salvamos igual ao que ela viu
    }
    ctx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    c.toBlob((b) => b && onShot(b, true), "image/jpeg", 0.92);
  };

  const shoot = () => {
    if (!timer) return capture();
    let n = timer;
    setCount(n);
    const t = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(t);
        setCount(null);
        capture();
      } else setCount(n);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="safe-top flex items-center justify-between px-4 py-2">
        <button type="button" onClick={onClose} className="press grid h-11 w-11 place-items-center rounded-full bg-white/15 text-lg" aria-label="Fechar câmera">
          ✕
        </button>
        <span className="font-bold capitalize">Foto de {angle}</span>
        <button type="button" onClick={() => setFacing(facing === "user" ? "environment" : "user")} className="press grid h-11 w-11 place-items-center rounded-full bg-white/15 text-xl" aria-label="Trocar câmera">
          🔄
        </button>
      </div>
      <div className="relative mx-auto aspect-[3/4] w-full max-w-lg flex-1 overflow-hidden">
        <video ref={video} playsInline muted className={cx("absolute inset-0 h-full w-full object-cover", facing === "user" && "-scale-x-100")} />
        <Silhouette angle={angle} className="pointer-events-none absolute inset-0 h-full w-full p-4 opacity-80" />
        {count != null && <div className="pop absolute inset-0 grid place-items-center text-8xl font-extrabold drop-shadow-lg">{count}</div>}
        {error && <div className="absolute inset-x-4 top-1/3 rounded-2xl bg-black/70 p-4 text-center">{error}</div>}
      </div>
      <p className="px-6 pt-2 text-center text-sm text-white/80">Encaixe o corpo na silhueta, com boa luz e roupa parecida em todas as fotos ✨</p>
      <div className="safe-bottom flex items-center justify-around px-6 py-4">
        <button type="button" onClick={() => setTimer(timer === 0 ? 3 : timer === 3 ? 10 : 0)} className="press h-12 w-16 rounded-full bg-white/15 font-bold" aria-label="Temporizador">
          ⏱ {timer ? `${timer}s` : "off"}
        </button>
        <button type="button" onClick={shoot} disabled={!!error || count != null} className="press h-20 w-20 rounded-full border-4 border-white bg-white/30 disabled:opacity-40" aria-label="Tirar foto" />
        <span className="w-16" />
      </div>
    </div>
  );
}

/** Botão invisível de "escolher da galeria" / câmera do sistema */
export function PickImage({ onPick, capture, children, variant = "soft", className }: { onPick: (f: File) => void; capture?: boolean; children: React.ReactNode; variant?: "aqua" | "soft" | "lilac"; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        {...(capture ? { capture: "environment" } : {})}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
      <Button variant={variant} className={className} onClick={() => ref.current?.click()}>
        {children}
      </Button>
    </>
  );
}
