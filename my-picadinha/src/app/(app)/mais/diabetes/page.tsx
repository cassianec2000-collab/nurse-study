"use client";
import { useState } from "react";
import { Back } from "@/components/back";
import { Button, Card, Choice, Empty, Field, Input, Notice, PageTitle, Sheet, Stat, toast } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { useNow } from "@/components/dose-card";
import { MOMENTOS_GLICEMIA, NIVEL_INFO, classificarGlicemia } from "@/lib/saude";
import { newId, useStore } from "@/lib/store";
import { fmtDate, fmtNum, isoDate } from "@/lib/tratamento";

const NIVEL_TOM = { baixa: "bg-rose text-rose-strong", alvo: "bg-mint text-mint-strong", acima: "bg-sun text-sun-strong", alta: "bg-rose text-rose-strong" } as const;

export default function Diabetes() {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const now = useNow();
  const readings = store.data.entries.filter((e) => e.kind === "glicemia").sort((a, b) => String(b.data.em ?? b.date).localeCompare(String(a.data.em ?? a.date)));
  const last14 = readings.filter((r) => r.date >= isoDate(new Date(now.getTime() - 14 * 86_400_000)));
  const avg = last14.length ? last14.reduce((s, r) => s + Number(r.data.valor), 0) / last14.length : null;
  const inRange = last14.length ? (last14.filter((r) => classificarGlicemia(Number(r.data.valor), String(r.data.momento)) === "alvo").length / last14.length) * 100 : null;
  const jejum = readings.filter((r) => r.data.momento === "jejum").map((r) => ({ date: r.date, value: Number(r.data.valor) }));
  const a1c = store.data.entries.filter((e) => e.kind === "exame" && String(e.data.nome).includes("HbA1c")).sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <div className="space-y-4">
      <Back />
      <PageTitle emoji="🩸" title="Diabetes" subtitle="Glicemia na palma da mão" action={<Button onClick={() => setOpen(true)}>+ Medir</Button>} />

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Média 14 dias" value={avg ? fmtNum(avg, 0) : "–"} sub="mg/dL" />
        <Stat label="No alvo" value={inRange != null ? `${fmtNum(inRange, 0)}%` : "–"} sub="das medidas" />
        <Stat label="HbA1c" value={a1c ? `${String(a1c.data.valor).replace(".", ",")}%` : "–"} sub={a1c ? fmtDate(a1c.date) : "anote em Exames"} />
      </div>

      {jejum.length >= 2 && (
        <Card>
          <h2 className="mb-2 font-extrabold">Glicemia de jejum (mg/dL)</h2>
          <WeightChart points={jejum} unit="mg/dL" />
        </Card>
      )}

      <Card>
        <h2 className="mb-1 font-extrabold">Medidas</h2>
        {readings.length === 0 ? (
          <Empty emoji="🩸" text="Anote suas glicemias para acompanhar como o tratamento está ajudando." />
        ) : (
          <ul className="divide-y divide-line">
            {readings.slice(0, 30).map((r) => {
              const v = Number(r.data.valor);
              const n = classificarGlicemia(v, String(r.data.momento));
              return (
                <li key={r.id} className="flex items-center gap-3 py-2">
                  <span className={`grid h-12 w-16 place-items-center rounded-2xl text-lg font-extrabold tabular-nums ${NIVEL_TOM[n]}`}>{v}</span>
                  <div className="flex-1">
                    <p className="font-bold">
                      {MOMENTOS_GLICEMIA.find((m) => m.id === r.data.momento)?.nome} · {NIVEL_INFO[n].emoji} {NIVEL_INFO[n].texto}
                    </p>
                    <p className="text-sm text-muted">
                      {fmtDate(String(r.data.em ?? r.date), { weekday: "short", day: "numeric", month: "short" })}
                      {r.data.em ? ` · ${new Date(String(r.data.em)).toTimeString().slice(0, 5)}` : ""}
                    </p>
                  </div>
                  <button type="button" aria-label="Apagar" className="press p-2 text-muted" onClick={() => confirm("Apagar esta medida?") && store.remove("entries", r.id)}>
                    🗑️
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card tone="aqua" className="space-y-1 text-sm">
        <h2 className="font-extrabold text-aqua-strong">Metas mais usadas (Sociedade Brasileira de Diabetes)</h2>
        <p>Jejum e antes das refeições: 80 a 130 mg/dL · 2 h depois de comer: até 180 mg/dL · HbA1c: até 7%.</p>
        <p className="font-bold">Seu médico pode combinar metas diferentes para você 💜</p>
      </Card>

      <Sheet open={open} onClose={() => setOpen(false)} title="Nova glicemia 🩸">
        {open && <GlicemiaForm onDone={() => setOpen(false)} />}
      </Sheet>
    </div>
  );
}

function GlicemiaForm({ onDone }: { onDone: () => void }) {
  const store = useStore();
  const [valor, setValor] = useState("");
  const [momento, setMomento] = useState<string>(new Date().getHours() < 10 ? "jejum" : "depois");
  const v = Number(valor);
  const valid = Number.isFinite(v) && v >= 20 && v <= 600;
  const nivel = valid ? classificarGlicemia(v, momento) : null;

  return (
    <div className="space-y-3">
      <Field label="Valor (mg/dL)">
        <Input inputMode="numeric" value={valor} onChange={(e) => setValor(e.target.value.replace(/\D/g, ""))} autoFocus className="text-center text-3xl font-extrabold" />
      </Field>
      <Field label="Momento">
        <Choice cols={2} value={momento} onChange={setMomento} options={MOMENTOS_GLICEMIA.map((m) => ({ value: m.id as string, label: m.nome }))} />
      </Field>
      {nivel === "baixa" && (
        <Notice tone="rose">
          Glicemia baixa! Regra dos 15: tome 15 g de açúcar rápido (1 colher de sopa de açúcar na água ou meio copo de suco), espere 15 minutos e meça de novo. Se não melhorar ou se sentir mal, procure atendimento. Avise seu médico 💜
        </Notice>
      )}
      {nivel === "alta" && <Notice tone="rose">Glicemia bem alta. Beba água e, se continuar alta ou tiver mal-estar, fale com seu médico ou procure atendimento 💜</Notice>}
      <Button
        big
        className="w-full"
        disabled={!valid}
        onClick={() => {
          store.upsert("entries", { id: newId(), user_id: store.userId, kind: "glicemia", date: isoDate(), data: { valor: v, momento, em: new Date().toISOString() } });
          toast(nivel === "alvo" ? "No alvo! 💚" : "Anotado 💜");
          onDone();
        }}
      >
        Salvar
      </Button>
    </div>
  );
}
