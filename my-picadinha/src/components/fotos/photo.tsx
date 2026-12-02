"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { cx } from "../ui";

/** Endereço da foto (do cofre do celular ou baixada da pasta privada) */
export function usePhotoUrl(path: string | null | undefined): string | null {
  const { fileUrl } = useStore();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (path) void fileUrl(path).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [path, fileUrl]);
  return path ? url : null;
}

export function Photo({ path, alt, className }: { path: string | null; alt: string; className?: string }) {
  const url = usePhotoUrl(path);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- fotos privadas (blob local), não passam pelo otimizador
    <img src={url} alt={alt} className={cx("object-cover", className)} draggable={false} />
  ) : (
    <div className={cx("animate-pulse bg-surface-2", className)} aria-label={alt} />
  );
}
