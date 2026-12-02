"use client";
/** "Meu Antes e Depois": tirar fotos com guia, galeria por mês, comparador e lembrete. */
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { cap, fmtDate, fmtDose, fmtKg } from "@/lib/tratamento";
import type { Angulo, ProgressPhoto } from "@/lib/types";
import { Camera, PickImage } from "../camera";
import { Button, Card, Choice, Empty, Sheet, cx, toast } from "../ui";
import { Comparador } from "./comparador";
import { Photo } from "./photo";
import { PhotoReview } from "./photo-review";

const ANGULOS: { value: Angulo; label: string }[] = [
  { value: "frente", label: "Frente" },
  { value: "lado", label: "Lado" },
  { value: "costas", label: "Costas" },
];

export function Progresso() {
  const store = useStore();
  const p = store.data.profile!;
  const [angle, setAngle] = useState<Angulo>("frente");
  const [camera, setCamera] = useState(false);
  const [shot, setShot] = useState<{ blob: Blob; guide: boolean } | null>(null);
  const [filter, setFilter] = useState<Angulo>("frente");
  const [open, setOpen] = useState<ProgressPhoto | null>(null);
  const [compare, setCompare] = useState(false);

  const all = store.data.photos;
  const shown = useMemo(() => all.filter((f) => f.angle === filter).sort((a, b) => b.taken_on.localeCompare(a.taken_on)), [all, filter]);
  const months = useMemo(() => {
    const m = new Map<string, ProgressPhoto[]>();
    for (const f of shown) {
      const k = f.taken_on.slice(0, 7);
      m.set(k, [...(m.get(k) ?? []), f]);
    }
    return [...m.entries()];
  }, [shown]);

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <h2 className="text-lg font-extrabold">Nova foto de progresso</h2>
        <Choice value={angle} onChange={setAngle} options={ANGULOS} />
        <div className="grid grid-cols-2 gap-2">
          <Button big onClick={() => setCamera(true)}>
            📸 Câmera
          </Button>
          <PickImage onPick={(f) => setShot({ blob: f, guide: false })} className="min-h-16 text-lg">
            🖼️ Galeria
          </PickImage>
        </div>
        <p className="text-sm text-muted">A câmera mostra uma silhueta-guia para você tirar sempre na mesma posição. Use o temporizador e apoie o celular 😉</p>
      </Card>

      {all.length >= 2 && (
        <Button big variant="lilac" className="w-full" onClick={() => setCompare(true)}>
          ✨ Comparar antes e depois
        </Button>
      )}

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Minha linha do tempo</h2>
          <span className="text-sm font-bold text-muted">🔒 só você vê</span>
        </div>
        <Choice value={filter} onChange={setFilter} options={ANGULOS.map((a) => ({ ...a, label: `${a.label} (${all.filter((f) => f.angle === a.value).length})` }))} />
        {months.length === 0 ? (
          <Empty emoji="📸" text="Suas fotos aparecem aqui, organizadas por mês. A primeira é a mais importante!" />
        ) : (
          months.map(([month, list]) => (
            <div key={month}>
              <h3 className="mb-2 font-extrabold text-muted">{cap(fmtDate(month + "-01", { month: "long", year: "numeric" }))}</h3>
              <div className="grid grid-cols-3 gap-2">
                {list.map((f) => (
                  <button key={f.id} type="button" onClick={() => setOpen(f)} className="press relative overflow-hidden rounded-2xl">
                    <Photo path={f.path} alt={`Foto de ${fmtDate(f.taken_on)}`} className="aspect-[3/4] w-full" />
                    <span className="absolute inset-x-1 bottom-1 rounded-full bg-black/45 px-1 py-0.5 text-center text-[11px] font-bold text-white">
                      {fmtDate(f.taken_on)}
                      {f.weight_kg ? ` · ${fmtKg(f.weight_kg)}` : ""}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </Card>

      <Card className="space-y-2">
        <h2 className="font-extrabold">🔔 Lembrete de foto</h2>
        <Choice
          value={p.photo_reminder_weeks}
          onChange={(v) => {
            store.saveProfile({ photo_reminder_weeks: v });
            toast(v ? `Combinado: lembro a cada ${v} semanas 💜` : "Lembrete de foto desligado");
          }}
          options={[
            { value: 0, label: "Desligado" },
            { value: 2, label: "A cada 2 sem." },
            { value: 4, label: "A cada 4 sem." },
          ]}
        />
      </Card>

      {camera && (
        <Camera
          angle={angle}
          onClose={() => setCamera(false)}
          onShot={(b, guide) => {
            setCamera(false);
            setShot({ blob: b, guide });
          }}
        />
      )}
      <Sheet open={!!shot} onClose={() => setShot(null)} title="Conferir foto">
        {shot && <PhotoReview blob={shot.blob} angle={angle} usedGuide={shot.guide} onDone={() => setShot(null)} />}
      </Sheet>
      <Sheet open={compare} onClose={() => setCompare(false)} title="Antes e depois ✨">
        {compare && <Comparador photos={shown.length >= 2 ? shown : all} />}
      </Sheet>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? fmtDate(open.taken_on, { day: "numeric", month: "long", year: "numeric" }) : ""}>
        {open && (
          <div className="space-y-3">
            <Photo path={open.path} alt="Foto de progresso" className="aspect-[3/4] w-full rounded-3xl" />
            <div className="flex flex-wrap gap-2 text-sm font-bold">
              <span className="rounded-full bg-surface-2 px-3 py-1">{cap(open.angle)}</span>
              {open.weight_kg && <span className="rounded-full bg-surface-2 px-3 py-1">{fmtKg(open.weight_kg)}</span>}
              {open.week && <span className="rounded-full bg-surface-2 px-3 py-1">semana {open.week}</span>}
              {open.dose_mg && <span className="rounded-full bg-surface-2 px-3 py-1">{fmtDose(open.dose_mg)}</span>}
            </div>
            <Button
              variant="danger"
              className={cx("w-full")}
              onClick={() => {
                if (!confirm("Apagar esta foto para sempre?")) return;
                store.remove("photos", open.id);
                store.removeFile(open.path);
                setOpen(null);
                toast("Foto apagada");
              }}
            >
              Apagar foto
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
