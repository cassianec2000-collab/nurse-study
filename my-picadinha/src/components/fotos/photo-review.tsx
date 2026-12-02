"use client";
/**
 * Depois de tirar/escolher a foto de progresso: confere, ajusta o borrão do rosto
 * (arrastando o círculo) e salva. O rosto é borrado ANTES de a foto sair do celular.
 */
import { useEffect, useRef, useState } from "react";
import { HEAD_GUIDE, blurCircles, canvasBlob, detectFaces, loadBitmap, toCanvas, type Circle } from "@/lib/imagem";
import { newId, useStore } from "@/lib/store";
import { currentWeek, isoDate, latestWeight, nearestEntry } from "@/lib/tratamento";
import type { Angulo } from "@/lib/types";
import { Button, Choice, Field, Input, Toggle, toast } from "../ui";

export function PhotoReview({ blob, angle: initialAngle, usedGuide, onDone }: { blob: Blob; angle: Angulo; usedGuide: boolean; onDone: () => void }) {
  const store = useStore();
  const p = store.data.profile!;
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [angle, setAngle] = useState<Angulo>(initialAngle);
  const [blur, setBlur] = useState(p.blur_faces && initialAngle !== "costas");
  const [circles, setCircles] = useState<Circle[]>([HEAD_GUIDE]);
  const [autoFound, setAutoFound] = useState(false);
  const [date, setDate] = useState(isoDate());
  const [weight, setWeight] = useState(() => {
    const w = nearestEntry(store.data.weights, isoDate(), "weight_kg") ?? latestWeight(store.data.weights, p.start_weight);
    return w ? String(w).replace(".", ",") : "";
  });
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const c = toCanvas(await loadBitmap(blob), 1600);
      if (!alive) return;
      setCanvas(c);
      setPreview(c.toDataURL("image/jpeg", 0.8));
      const faces = await detectFaces(c);
      if (alive && faces?.length) {
        setCircles(faces);
        setAutoFound(true);
      } else if (alive && !usedGuide) {
        setCircles([{ ...HEAD_GUIDE, y: 0.12 }]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [blob, usedGuide]);

  const ratio = canvas ? canvas.width / canvas.height : 0.75; // largura ÷ altura

  const move = (e: React.PointerEvent) => {
    if (drag.current == null || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setCircles((cs) => cs.map((c, i) => (i === drag.current ? { ...c, x, y } : c)));
  };

  const save = async () => {
    if (!canvas) return;
    setBusy(true);
    try {
      const out = document.createElement("canvas");
      out.width = canvas.width;
      out.height = canvas.height;
      out.getContext("2d")!.drawImage(canvas, 0, 0);
      if (blur) blurCircles(out, circles);
      const file = await canvasBlob(out, 0.86);
      const id = newId();
      const path = `${store.userId}/progresso/${id}.jpg`;
      await store.saveFile(path, file);
      const w = Number(weight.replace(",", "."));
      const kg = weight.trim() && Number.isFinite(w) && w > 30 ? w : null;
      store.upsert("photos", { id, user_id: store.userId, taken_on: date, angle, path, weight_kg: kg, week: currentWeek(p.start_date, new Date(date + "T12:00")), dose_mg: p.current_dose });
      if (kg && !store.data.weights.some((e) => e.date === date && e.weight_kg != null)) {
        store.upsert("weights", { id: newId(), user_id: store.userId, date, weight_kg: kg, waist_cm: null, hip_cm: null, notes: null });
      }
      toast("Foto guardada só para você 🔒💜");
      onDone();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não deu para salvar a foto.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div ref={box} className="relative mx-auto w-full max-w-sm touch-none overflow-hidden rounded-3xl bg-surface-2"
        style={{ aspectRatio: canvas ? `${canvas.width} / ${canvas.height}` : "3 / 4" }} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- prévia local */}
        {preview && <img src={preview} alt="Prévia da foto" className="h-full w-full object-cover" />}
        {blur &&
          circles.map((c, i) => (
            <div
              key={i}
              onPointerDown={(e) => {
                drag.current = i;
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              className="absolute cursor-grab rounded-full border-2 border-dashed border-white bg-white/30 backdrop-blur-xl"
              style={{ left: `${(c.x - c.r) * 100}%`, top: `${(c.y - (c.r * 1.2 * ratio)) * 100}%`, width: `${c.r * 200}%`, aspectRatio: "1 / 1.2" }}
              aria-label="Área borrada: arraste para cima do rosto"
            />
          ))}
      </div>
      {blur && (
        <div className="space-y-2">
          <p className="text-center text-sm text-muted">{autoFound ? "Achei o rosto e borrei ✨ " : ""}Arraste o círculo para cima do rosto. Ele é borrado antes de salvar.</p>
          <Field label="Tamanho do borrão">
            <input type="range" min={0.05} max={0.3} step={0.01} value={circles[0]?.r ?? 0.12} onChange={(e) => setCircles((cs) => cs.map((c) => ({ ...c, r: Number(e.target.value) })))} className="w-full accent-[var(--lilac)]" />
          </Field>
        </div>
      )}
      <Toggle checked={blur} onChange={setBlur} label="Borrar o rosto" hint="Mais privacidade, se um dia você quiser mostrar a comparação" />
      <Field label="Ângulo">
        <Choice<Angulo> value={angle} onChange={setAngle} options={[{ value: "frente", label: "Frente" }, { value: "lado", label: "Lado" }, { value: "costas", label: "Costas" }]} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Data">
          <Input type="date" value={date} max={isoDate()} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Peso do dia (kg)">
          <Input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="opcional" />
        </Field>
      </div>
      <Button big className="w-full" onClick={save} disabled={!canvas || busy}>
        {busy ? "Guardando…" : "Guardar foto 🔒"}
      </Button>
    </div>
  );
}
