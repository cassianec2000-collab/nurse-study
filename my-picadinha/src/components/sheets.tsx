"use client";
/** Folhas de registro rápido: picadinha, peso/medidas e "como estou me sentindo". */
import { useState } from "react";
import { newId, useStore } from "@/lib/store";
import { SINTOMAS } from "@/lib/saude";
import { DOSES, fmtDose, isoDate, suggestSite } from "@/lib/tratamento";
import type { LocalAplicacao } from "@/lib/types";
import { BodyMap } from "./body-map";
import { Button, Choice, Field, Input, Sheet, TextArea, cx, toast } from "./ui";

const localDateTime = (d = new Date()) => `${isoDate(d)}T${d.toTimeString().slice(0, 5)}`;
const num = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : null;
};

export function InjectionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Tomei minha picadinha ✅">
      {open && <InjectionForm onDone={onClose} />}
    </Sheet>
  );
}

function InjectionForm({ onDone }: { onDone: () => void }) {
  const { data, upsert, saveProfile, userId } = useStore();
  const p = data.profile!;
  const suggested = suggestSite(data.injections);
  const [when, setWhen] = useState(localDateTime());
  const [dose, setDose] = useState(p.current_dose);
  const [site, setSite] = useState<LocalAplicacao>(suggested);
  const [notes, setNotes] = useState("");

  const save = () => {
    upsert("injections", { id: newId(), user_id: userId, taken_at: new Date(when).toISOString(), dose_mg: dose, site, notes: notes.trim() || null });
    if (dose !== p.current_dose) saveProfile({ current_dose: dose });
    toast("Registrada! Você é incrível 💜");
    onDone();
  };

  return (
    <div className="space-y-4">
      <Field label="Quando">
        <Input type="datetime-local" value={when} max={localDateTime()} onChange={(e) => setWhen(e.target.value)} />
      </Field>
      <Field label="Dose">
        <Choice cols={3} value={dose} onChange={setDose} options={DOSES.map((d) => ({ value: d as number, label: fmtDose(d) }))} />
      </Field>
      <Field label="Onde aplicou">
        <BodyMap value={site} onChange={setSite} suggested={suggested} history={data.injections} />
      </Field>
      <Field label="Observações (opcional)">
        <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: senti um pouquinho de enjoo à noite" maxLength={500} />
      </Field>
      <Button big className="w-full" onClick={save}>
        Salvar picadinha 💉
      </Button>
    </div>
  );
}

export function WeightSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Registrar peso e medidas ⚖️">
      {open && <WeightForm onDone={onClose} />}
    </Sheet>
  );
}

function WeightForm({ onDone }: { onDone: () => void }) {
  const { upsert, userId } = useStore();
  const [date, setDate] = useState(isoDate());
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [hip, setHip] = useState("");
  const w = num(weight);
  const wa = num(waist);
  const h = num(hip);
  const valid = (w == null || (w > 30 && w < 350)) && (w || wa || h);

  const save = () => {
    upsert("weights", { id: newId(), user_id: userId, date, weight_kg: w, waist_cm: wa, hip_cm: h, notes: null });
    toast("Anotado! Cada passinho conta 💚");
    onDone();
  };
  return (
    <div className="space-y-3">
      <Field label="Data">
        <Input type="date" value={date} max={isoDate()} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Peso (kg)">
        <Input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Ex.: 78,4" autoFocus />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Cintura (cm)">
          <Input inputMode="decimal" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="opcional" />
        </Field>
        <Field label="Quadril (cm)">
          <Input inputMode="decimal" value={hip} onChange={(e) => setHip(e.target.value)} placeholder="opcional" />
        </Field>
      </div>
      <p className="text-sm text-muted">Dica: pese-se no mesmo horário, de preferência de manhã, em jejum 🌅</p>
      <Button big className="w-full" disabled={!valid} onClick={save}>
        Salvar
      </Button>
    </div>
  );
}

export function SymptomSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { upsert, userId } = useStore();
  const [chosen, setChosen] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [level, setLevel] = useState(2);
  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const save = () => {
    upsert("entries", { id: newId(), user_id: userId, kind: "sintoma", date: isoDate(), data: { sintomas: chosen, intensidade: chosen.includes("bem") ? 0 : level, nota: note.trim() || null } });
    toast(chosen.includes("bem") ? "Que alegria! 🌈" : "Anotado. Cuide-se com carinho 🤍");
    setChosen([]);
    setNote("");
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Como você está hoje? 🤍">
      <div className="grid grid-cols-2 gap-2">
        {SINTOMAS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => toggle(s.id)}
            className={cx("press flex min-h-14 items-center gap-2 rounded-2xl border px-3 text-left font-bold", chosen.includes(s.id) ? "border-lilac bg-lilac-soft" : "border-line bg-surface")}
          >
            <span className="text-2xl">{s.emoji}</span>
            {s.nome}
          </button>
        ))}
      </div>
      {chosen.some((c) => c !== "bem") && (
        <div className="mt-4">
          <Field label="Intensidade">
            <Choice cols={3} value={level} onChange={setLevel} options={[{ value: 1, label: "Leve" }, { value: 2, label: "Média" }, { value: 3, label: "Forte" }]} />
          </Field>
        </div>
      )}
      <div className="mt-4">
        <Field label="Quer anotar algo?">
          <TextArea value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} />
        </Field>
      </div>
      {level === 3 && chosen.some((c) => c !== "bem") && (
        <p className="mt-3 rounded-2xl bg-rose px-4 py-3 text-sm font-semibold text-rose-strong">
          Sintomas fortes, dor na barriga que não passa ou vômitos repetidos merecem atenção: fale com seu médico ou procure atendimento, tá? 💜
        </p>
      )}
      <Button big className="mt-4 w-full" disabled={!chosen.length} onClick={save}>
        Salvar
      </Button>
    </Sheet>
  );
}
