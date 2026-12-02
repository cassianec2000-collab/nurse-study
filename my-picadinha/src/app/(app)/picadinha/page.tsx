"use client";
/** Aba Picadinha 💉: dose da semana, configuração, linha do tempo das doses, bula e histórico. */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DoseCard } from "@/components/dose-card";
import { InjectionSheet } from "@/components/sheets";
import { Button, Card, Choice, Empty, Field, Input, MEDICAL_NOTE, PageTitle, Sheet, toast } from "@/components/ui";
import { useStore } from "@/lib/store";
import { DIAS, DOSES, bulaNextStep, cap, doseTimeline, fmtDate, fmtDose, fmtTime, localNome } from "@/lib/tratamento";

export default function PicadinhaPage() {
  return (
    <Suspense>
      <Picadinha />
    </Suspense>
  );
}

function Picadinha() {
  const { data, remove } = useStore();
  const p = data.profile!;
  const params = useSearchParams();
  const [register, setRegister] = useState(params.get("registrar") === "1");
  const [config, setConfig] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const history = [...data.injections].sort((a, b) => b.taken_at.localeCompare(a.taken_at));
  const phases = doseTimeline(data.injections);
  const weeksOnDose = phases.at(-1)?.dose === p.current_dose ? phases.at(-1)!.weeks : 0;
  const bula = bulaNextStep(p.current_dose, weeksOnDose);

  return (
    <div className="space-y-4">
      <PageTitle emoji="💉" title="Minha picadinha" subtitle={`Toda ${DIAS[p.injection_weekday]} às ${p.injection_time} · ${fmtDose(p.current_dose)}`} />

      <DoseCard onRegister={() => setRegister(true)} />

      <Button big variant="lilac" className="w-full" onClick={() => setRegister(true)}>
        Tomei minha picadinha ✅
      </Button>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Meu esquema</h2>
          <Button variant="ghost" onClick={() => setConfig(true)}>
            Alterar
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Info label="Dia" value={cap(DIAS[p.injection_weekday])} />
          <Info label="Horário" value={p.injection_time} />
          <Info label="Dose" value={fmtDose(p.current_dose)} />
        </div>
        <div className="rounded-2xl bg-lilac-soft px-4 py-3">
          <p className="text-sm font-bold text-lilac-strong">Próxima dose prescrita pelo médico</p>
          <p className="mt-0.5">
            {p.next_dose_prescribed ? <b>{fmtDose(p.next_dose_prescribed)}</b> : <span className="text-muted">ainda não anotada</span>}
            {p.next_dose_note ? ` · ${p.next_dose_note}` : ""}
          </p>
        </div>
        <Link href="/mais/lembretes" className="press block rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold">
          🔔 Lembretes no celular →
        </Link>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-extrabold">Minha linha do tempo 🌱</h2>
        {phases.length === 0 ? (
          <p className="text-muted">Quando você registrar as picadinhas, as fases das doses aparecem aqui.</p>
        ) : (
          <ol className="relative ml-2 border-l-2 border-aqua-soft pl-4">
            {phases.map((f, i) => (
              <li key={i} className="mb-3 last:mb-0">
                <span className={`absolute -left-[9px] mt-1 h-4 w-4 rounded-full border-2 border-surface ${f.current ? "bg-lilac" : "bg-aqua"}`} />
                <p className="font-extrabold">
                  {fmtDose(f.dose)} por {f.weeks} {f.weeks === 1 ? "semana" : "semanas"} {f.current && <span className="ml-1 rounded-full bg-lilac-soft px-2 py-0.5 text-xs text-lilac-strong">atual</span>}
                </p>
                <p className="text-sm text-muted">
                  {fmtDate(f.start)} {f.start !== f.end ? `a ${fmtDate(f.end)}` : ""}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card tone="aqua" className="space-y-2">
        <h2 className="text-lg font-extrabold text-aqua-strong">📖 O que diz a bula</h2>
        <p className="text-sm">
          O tratamento começa com <b>2,5 mg por 4 semanas</b>. Depois, a dose pode subir de <b>2,5 em 2,5 mg</b>, com pelo menos <b>4 semanas</b> em cada dose, até no máximo <b>15 mg</b> por semana.
        </p>
        {bula.proxima && (
          <p className="text-sm">
            Você está há {weeksOnDose} {weeksOnDose === 1 ? "semana" : "semanas"} com {fmtDose(p.current_dose)}.{" "}
            {bula.semanasFaltando > 0 ? `Pela bula, a próxima mudança só depois de mais ${bula.semanasFaltando} ${bula.semanasFaltando === 1 ? "semana" : "semanas"}.` : `Pela bula, a dose de ${fmtDose(bula.proxima)} já seria possível — se o seu médico indicar.`}
          </p>
        )}
        <p className="text-sm font-bold">⚠️ {MEDICAL_NOTE} Nunca mude a dose por conta própria.</p>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-extrabold">Histórico</h2>
        {history.length === 0 ? (
          <Empty emoji="💉" text="Nenhuma picadinha registrada ainda." />
        ) : (
          <ul className="divide-y divide-line">
            {(showAll ? history : history.slice(0, 8)).map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-aqua-soft text-sm font-extrabold text-aqua-strong">{fmtDose(i.dose_mg).replace(" mg", "")}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {fmtDate(i.taken_at, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(i.taken_at)}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {localNome(i.site)}
                    {i.notes ? ` · ${i.notes}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Apagar registro"
                  className="press grid h-10 w-10 place-items-center rounded-full text-muted"
                  onClick={() => {
                    if (confirm("Apagar este registro?")) {
                      remove("injections", i.id);
                      toast("Registro apagado");
                    }
                  }}
                >
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        )}
        {history.length > 8 && !showAll && (
          <Button variant="ghost" className="w-full" onClick={() => setShowAll(true)}>
            Ver todas ({history.length})
          </Button>
        )}
      </Card>

      <InjectionSheet open={register} onClose={() => setRegister(false)} />
      {config && <ConfigSheet open onClose={() => setConfig(false)} />}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-2 py-3">
      <div className="text-xs font-bold uppercase text-muted">{label}</div>
      <div className="font-extrabold">{value}</div>
    </div>
  );
}

function ConfigSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, saveProfile } = useStore();
  const p = data.profile!;
  const [weekday, setWeekday] = useState(p.injection_weekday);
  const [time, setTime] = useState(p.injection_time);
  const [dose, setDose] = useState(p.current_dose);
  const [next, setNext] = useState<number | null>(p.next_dose_prescribed);
  const [note, setNote] = useState(p.next_dose_note ?? "");

  return (
    <Sheet open={open} onClose={onClose} title="Meu esquema 💉">
      <div className="space-y-4">
        <Field label="Dia da semana">
          <Choice cols={4} value={weekday} onChange={setWeekday} options={DIAS.map((d, i) => ({ value: i, label: d.slice(0, 3) }))} />
        </Field>
        <Field label="Horário">
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value || "20:00")} />
        </Field>
        <Field label="Dose atual">
          <Choice cols={3} value={dose} onChange={setDose} options={DOSES.map((d) => ({ value: d as number, label: fmtDose(d) }))} />
        </Field>
        <Field label="Próxima dose prescrita pelo médico">
          <Choice cols={4} value={next} onChange={setNext} options={[{ value: null, label: "—" }, ...DOSES.map((d) => ({ value: d as number | null, label: fmtDose(d) }))]} />
        </Field>
        <Field label="Quando / observação do médico">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: a partir de 15/01, se estiver bem" maxLength={120} />
        </Field>
        <p className="text-sm text-muted">{MEDICAL_NOTE}</p>
        <Button
          big
          className="w-full"
          onClick={() => {
            saveProfile({ injection_weekday: weekday, injection_time: time, current_dose: dose, next_dose_prescribed: next, next_dose_note: note.trim() || null });
            toast("Esquema atualizado 💜");
            onClose();
          }}
        >
          Salvar
        </Button>
      </div>
    </Sheet>
  );
}
