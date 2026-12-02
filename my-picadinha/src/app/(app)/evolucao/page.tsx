"use client";
/** Evolução 📊: peso, medidas, IMC, sintomas e conquistas. */
import { useState } from "react";
import { SymptomSheet, WeightSheet } from "@/components/sheets";
import { Button, Card, Choice, Empty, PageTitle, Stat, toast } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { SINTOMAS } from "@/lib/saude";
import { useStore } from "@/lib/store";
import { bmi, currentWeek, daysBetween, fmtDate, fmtKg, fmtNum, latestWeight, parseDate } from "@/lib/tratamento";

function bmiLabel(v: number) {
  if (v < 18.5) return "abaixo do peso";
  if (v < 25) return "peso adequado";
  if (v < 30) return "sobrepeso";
  if (v < 35) return "obesidade grau 1";
  if (v < 40) return "obesidade grau 2";
  return "obesidade grau 3";
}

export default function Evolucao() {
  const { data, remove } = useStore();
  const p = data.profile!;
  const [sheet, setSheet] = useState<"peso" | "sintoma" | null>(null);
  const [metric, setMetric] = useState<"peso" | "cintura">("peso");

  const weights = data.weights.filter((w) => w.weight_kg != null).map((w) => ({ date: w.date, value: w.weight_kg! }));
  const waists = data.weights.filter((w) => w.waist_cm != null).map((w) => ({ date: w.date, value: w.waist_cm! }));
  const current = latestWeight(data.weights, p.start_weight);
  const first = [...weights].sort((a, b) => a.date.localeCompare(b.date))[0];
  const startW = p.start_weight ?? first?.value ?? null;
  const lost = startW && current ? startW - current : null;
  const pct = lost && startW ? (lost / startW) * 100 : null;
  const imc = bmi(current, p.height_cm);
  const startDate = p.start_date ?? first?.date;
  const weeks = startDate ? Math.max(1, daysBetween(parseDate(startDate), new Date()) / 7) : null;
  const perWeek = lost && weeks ? lost / weeks : null;
  const sortedW = [...waists].sort((a, b) => a.date.localeCompare(b.date));
  const waistLost = sortedW.length >= 2 ? sortedW[0].value - sortedW.at(-1)!.value : null;

  const history = [...data.weights].sort((a, b) => b.date.localeCompare(a.date));
  const symptoms = data.entries.filter((e) => e.kind === "sintoma").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);

  const marcos = [5, 10, 15, 20].filter((m) => pct && pct >= m);
  const week = currentWeek(p.start_date);

  return (
    <div className="space-y-4">
      <PageTitle emoji="📊" title="Minha evolução" subtitle={week ? `Semana ${week} · cada passinho conta 💚` : "Cada passinho conta 💚"} />

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Peso atual" value={fmtKg(current)} sub={startW ? `começou com ${fmtKg(startW)}` : undefined} />
        <Stat label="Já eliminou" value={lost && lost > 0 ? `${fmtNum(lost)} kg` : "–"} sub={pct && pct > 0 ? `${fmtNum(pct)}% do peso inicial` : undefined} />
        <Stat label="IMC" value={imc ? fmtNum(imc) : "–"} sub={imc ? `${bmiLabel(imc)} (OMS)` : "preencha a altura no perfil"} />
        <Stat label="Média por semana" value={perWeek && perWeek > 0 ? `${fmtNum(perWeek)} kg` : "–"} sub={waistLost && waistLost > 0 ? `cintura −${fmtNum(waistLost, 0)} cm` : undefined} />
      </div>

      {marcos.length > 0 && (
        <Card tone="mint">
          <p className="font-extrabold text-mint-strong">🏅 Conquistas</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {marcos.map((m) => (
              <span key={m} className="pop rounded-full bg-surface px-3 py-1 text-sm font-bold">
                −{m}% do peso inicial ✨
              </span>
            ))}
          </div>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{metric === "peso" ? "Peso (kg)" : "Cintura (cm)"}</h2>
          <Button variant="soft" onClick={() => setSheet("peso")}>
            + Registrar
          </Button>
        </div>
        <Choice cols={2} value={metric} onChange={setMetric} options={[{ value: "peso" as const, label: "⚖️ Peso" }, { value: "cintura" as const, label: "📏 Cintura" }]} />
        {(metric === "peso" ? weights : waists).length === 0 ? (
          <Empty emoji="📈" text="Registre seu peso e medidas para ver o gráfico crescer junto com você." />
        ) : (
          <WeightChart points={metric === "peso" ? weights : waists} goal={metric === "peso" ? p.goal_weight : null} unit={metric === "peso" ? "kg" : "cm"} />
        )}
        <p className="text-xs text-muted">O peso oscila de um dia para o outro (água, intestino, ciclo). Olhe a tendência, não um dia só 💜</p>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-extrabold">Registros</h2>
        {history.length === 0 ? (
          <p className="text-muted">Nenhum registro ainda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-muted">
                <th className="py-1">Data</th>
                <th>Peso</th>
                <th>Cintura</th>
                <th>Quadril</th>
                <th className="sr-only">Apagar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {history.slice(0, 30).map((w) => (
                <tr key={w.id}>
                  <td className="py-2 font-bold">{fmtDate(w.date, { day: "numeric", month: "short", year: "2-digit" })}</td>
                  <td className="tabular-nums">{w.weight_kg ? fmtKg(w.weight_kg) : "–"}</td>
                  <td className="tabular-nums">{w.waist_cm ? `${fmtNum(w.waist_cm)} cm` : "–"}</td>
                  <td className="tabular-nums">{w.hip_cm ? `${fmtNum(w.hip_cm)} cm` : "–"}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      aria-label="Apagar registro"
                      className="press p-2 text-muted"
                      onClick={() => {
                        if (confirm("Apagar este registro?")) {
                          remove("weights", w.id);
                          toast("Registro apagado");
                        }
                      }}
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Como tenho me sentido</h2>
          <Button variant="soft" onClick={() => setSheet("sintoma")}>
            + Anotar
          </Button>
        </div>
        {symptoms.length === 0 ? (
          <p className="text-muted">Anote enjoos, intestino, cansaço… Ajuda muito na conversa com o médico 🩺</p>
        ) : (
          <ul className="divide-y divide-line">
            {symptoms.map((s) => {
              const ids = (s.data.sintomas as string[]) ?? [];
              return (
                <li key={s.id} className="py-2">
                  <p className="font-bold">
                    {fmtDate(s.date, { weekday: "short", day: "numeric", month: "short" })} · {ids.map((id) => SINTOMAS.find((x) => x.id === id)?.emoji).join(" ")}
                  </p>
                  <p className="text-sm text-muted">
                    {ids.map((id) => SINTOMAS.find((x) => x.id === id)?.nome).join(", ")}
                    {s.data.intensidade ? ` · ${["", "leve", "média", "forte"][Number(s.data.intensidade)]}` : ""}
                    {s.data.nota ? ` · ${String(s.data.nota)}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <WeightSheet open={sheet === "peso"} onClose={() => setSheet(null)} />
      <SymptomSheet open={sheet === "sintoma"} onClose={() => setSheet(null)} />
    </div>
  );
}
