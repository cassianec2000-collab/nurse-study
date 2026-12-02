"use client";
/** Comparador: duas fotos lado a lado ou com controle deslizante + imagem para salvar. */
import { useMemo, useState } from "react";
import { blobGet } from "@/lib/blobs";
import { composeComparison, shareOrDownload } from "@/lib/imagem";
import { useStore } from "@/lib/store";
import { compareSummary, daysBetween, fmtDate, nearestEntry, parseDate } from "@/lib/tratamento";
import type { ProgressPhoto } from "@/lib/types";
import { Button, Choice, Select, Toggle, cx, toast } from "../ui";
import { Photo, usePhotoUrl } from "./photo";

const label = (f: ProgressPhoto) => `${fmtDate(f.taken_on, { day: "numeric", month: "short", year: "2-digit" })}${f.week ? ` · sem. ${f.week}` : ""}`;

export function Comparador({ photos }: { photos: ProgressPhoto[] }) {
  const store = useStore();
  const p = store.data.profile!;
  const sorted = useMemo(() => [...photos].sort((a, b) => a.taken_on.localeCompare(b.taken_on)), [photos]);
  const [beforeId, setBeforeId] = useState(sorted[0]?.id ?? "");
  const [afterId, setAfterId] = useState(sorted.at(-1)?.id ?? "");
  const [mode, setMode] = useState<"lado" | "deslizar">("deslizar");
  const [pos, setPos] = useState(50);
  const [mark, setMark] = useState(p.watermark);
  const [busy, setBusy] = useState(false);

  const before = sorted.find((f) => f.id === beforeId) ?? sorted[0];
  const after = sorted.find((f) => f.id === afterId) ?? sorted.at(-1);
  const beforeUrl = usePhotoUrl(before?.path);
  const afterUrl = usePhotoUrl(after?.path);
  if (!before || !after || sorted.length < 2) return null;

  const w = (f: ProgressPhoto) => f.weight_kg ?? nearestEntry(store.data.weights, f.taken_on, "weight_kg");
  const summary = compareSummary({
    days: daysBetween(parseDate(before.taken_on), parseDate(after.taken_on)),
    weightBefore: w(before),
    weightAfter: w(after),
    waistBefore: nearestEntry(store.data.weights, before.taken_on, "waist_cm"),
    waistAfter: nearestEntry(store.data.weights, after.taken_on, "waist_cm"),
  });

  const exportImage = async () => {
    setBusy(true);
    try {
      const get = async (path: string): Promise<Blob> => (await blobGet(path)) ?? (await fetch((await store.fileUrl(path))!).then((r) => r.blob()));
      const blob = await composeComparison({
        before: await get(before.path),
        after: await get(after.path),
        beforeLabel: `Antes · ${fmtDate(before.taken_on, { day: "numeric", month: "short", year: "2-digit" })}`,
        afterLabel: `Depois · ${fmtDate(after.taken_on, { day: "numeric", month: "short", year: "2-digit" })}`,
        summary,
        watermark: mark,
      });
      await shareOrDownload(blob, `minha-evolucao-${after.taken_on}.jpg`);
    } catch {
      toast("Não deu para gerar a imagem agora 😕");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Select value={before.id} onChange={(e) => setBeforeId(e.target.value)} aria-label="Foto do antes">
          {sorted.map((f) => (
            <option key={f.id} value={f.id}>
              Antes: {label(f)}
            </option>
          ))}
        </Select>
        <Select value={after.id} onChange={(e) => setAfterId(e.target.value)} aria-label="Foto do depois">
          {sorted.map((f) => (
            <option key={f.id} value={f.id}>
              Depois: {label(f)}
            </option>
          ))}
        </Select>
      </div>
      <Choice cols={2} value={mode} onChange={setMode} options={[{ value: "deslizar" as const, label: "↔ Deslizar" }, { value: "lado" as const, label: "▯▯ Lado a lado" }]} />

      {mode === "lado" ? (
        <div className="grid grid-cols-2 gap-2">
          {[before, after].map((f, i) => (
            <figure key={f.id} className="relative overflow-hidden rounded-2xl">
              <Photo path={f.path} alt={i ? "Depois" : "Antes"} className="aspect-[3/4] w-full" />
              <figcaption className={cx("absolute bottom-2 left-2 rounded-full px-3 py-1 text-xs font-bold text-white", i ? "bg-aqua-strong/90" : "bg-lilac-strong/90")}>
                {i ? "Depois" : "Antes"} · {fmtDate(f.taken_on)}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="relative aspect-[3/4] w-full touch-none select-none overflow-hidden rounded-3xl bg-surface-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- fotos privadas locais */}
          {afterUrl && <img src={afterUrl} alt="Depois" className="absolute inset-0 h-full w-full object-cover" draggable={false} />}
          {/* eslint-disable-next-line @next/next/no-img-element -- fotos privadas locais */}
          {beforeUrl && <img src={beforeUrl} alt="Antes" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} draggable={false} />}
          <div className="pointer-events-none absolute inset-y-0 w-1 bg-white shadow" style={{ left: `calc(${pos}% - 2px)` }}>
            <span className="absolute top-1/2 left-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-lg text-lilac-strong shadow">↔</span>
          </div>
          <span className="absolute bottom-2 left-2 rounded-full bg-lilac-strong/90 px-3 py-1 text-xs font-bold text-white">Antes · {fmtDate(before.taken_on)}</span>
          <span className="absolute right-2 bottom-2 rounded-full bg-aqua-strong/90 px-3 py-1 text-xs font-bold text-white">Depois · {fmtDate(after.taken_on)}</span>
          <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Arraste para revelar o antes e o depois" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
        </div>
      )}

      <p className="rounded-2xl bg-mint px-4 py-3 text-center text-lg font-extrabold text-mint-strong">{summary}</p>
      <Toggle checked={mark} onChange={setMark} label="Marca d'água “My Picadinha”" />
      <Button big className="w-full" onClick={exportImage} disabled={busy}>
        {busy ? "Montando…" : "Salvar imagem no celular 📲"}
      </Button>
    </div>
  );
}
