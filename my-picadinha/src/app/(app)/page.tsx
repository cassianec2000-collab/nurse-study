"use client";
/** Início 🏠: carinho do dia, jornada, picadinha da semana e atalhos. */
import Link from "next/link";
import { useState } from "react";
import { DoseCard, useNow } from "@/components/dose-card";
import { PenIcon } from "@/components/logo";
import { InjectionSheet, SymptomSheet, WeightSheet } from "@/components/sheets";
import { Card, Stat, toast } from "@/components/ui";
import { proteinToday, waterToday } from "@/lib/hoje";
import { proteinGoal } from "@/lib/prato";
import { newId, useStore } from "@/lib/store";
import { currentWeek, fmtKg, fmtNum, fraseDoDia, greeting, isoDate, journeyLabel, latestWeight, totalWeeks } from "@/lib/tratamento";

export default function Inicio() {
  const store = useStore();
  const { data } = store;
  const p = data.profile!;
  const now = useNow();
  const [sheet, setSheet] = useState<"dose" | "peso" | "sintoma" | null>(null);

  const week = currentWeek(p.start_date, now);
  const total = totalWeeks(p.duration_months);
  const current = latestWeight(data.weights, p.start_weight);
  const lost = p.start_weight && current ? p.start_weight - current : null;
  const toGoal = p.goal_weight && current ? current - p.goal_weight : null;
  const goalPct = p.start_weight && p.goal_weight && current && p.start_weight > p.goal_weight ? Math.min(100, Math.max(0, ((p.start_weight - current) / (p.start_weight - p.goal_weight)) * 100)) : null;
  const water = waterToday(data);
  const protein = proteinToday(data);
  const pGoal = proteinGoal(p.goal_weight, p.protein_goal_g);

  const addWater = () => {
    store.upsert("entries", { id: newId(), user_id: store.userId, kind: "agua", date: isoDate(), data: { ml: 250 } });
    toast(water + 250 >= p.water_goal_ml ? "Meta de água batida! 💧🎉" : "+1 copo de água 💧");
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between pt-3">
        <div>
          <p className="text-sm font-bold text-muted">{now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="text-2xl font-extrabold">{greeting(p.nickname, now)}</h1>
        </div>
        <Link href="/mais/perfil" aria-label="Meu perfil">
          <PenIcon size={52} />
        </Link>
      </header>

      <Card tone="aqua">
        <p className="font-extrabold text-aqua-strong">{journeyLabel(p, now)}</p>
        {week && total && (
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface/70" role="progressbar" aria-valuenow={week} aria-valuemin={1} aria-valuemax={total} aria-label="Semanas da jornada">
            <div className="h-full rounded-full bg-aqua" style={{ width: `${Math.min(100, (week / total) * 100)}%` }} />
          </div>
        )}
        <p className="mt-2 text-sm">{fraseDoDia(now)}</p>
      </Card>

      <DoseCard onRegister={() => setSheet("dose")} />

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Meu progresso 💚</h2>
          <Link href="/evolucao" className="text-sm font-bold text-lilac-strong">
            Ver evolução →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Peso atual" value={fmtKg(current)} />
          <Stat label="Já foram" value={lost != null && lost > 0 ? `−${fmtNum(lost)} kg` : "–"} />
          <Stat label="Até a meta" value={toGoal != null ? (toGoal <= 0 ? "🎉" : `${fmtNum(toGoal)} kg`) : "–"} />
        </div>
        {goalPct != null && (
          <div className="mt-3">
            <div className="h-3 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-gradient-to-r from-aqua to-lilac" style={{ width: `${goalPct}%` }} />
            </div>
            <p className="mt-1 text-right text-xs font-bold text-muted">{fmtNum(goalPct, 0)}% do caminho até a meta</p>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <QuickAction emoji="⚖️" label="Registrar peso" onClick={() => setSheet("peso")} />
        <QuickAction emoji="🍽️" label="Fotografar prato" href="/fotos?aba=pratos&novo=1" />
        <QuickAction emoji="💧" label={`Água: ${fmtNum(water / 1000)} de ${fmtNum(p.water_goal_ml / 1000)} L`} sub="toque para +1 copo" onClick={addWater} />
        <QuickAction emoji="🤍" label="Como estou hoje" onClick={() => setSheet("sintoma")} />
      </div>

      <Card tone="lilac">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-extrabold text-lilac-strong">Proteína de hoje 💪</p>
            <p className="text-sm">
              {protein} g de ~{pGoal} g (pelos pratos fotografados)
            </p>
          </div>
          <span className="text-3xl">{protein >= pGoal ? "🏆" : "🍗"}</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface/70">
          <div className="h-full rounded-full bg-lilac" style={{ width: `${Math.min(100, (protein / pGoal) * 100)}%` }} />
        </div>
      </Card>

      <InjectionSheet open={sheet === "dose"} onClose={() => setSheet(null)} />
      <WeightSheet open={sheet === "peso"} onClose={() => setSheet(null)} />
      <SymptomSheet open={sheet === "sintoma"} onClose={() => setSheet(null)} />
    </div>
  );
}

function QuickAction({ emoji, label, sub, onClick, href }: { emoji: string; label: string; sub?: string; onClick?: () => void; href?: string }) {
  const inner = (
    <>
      <span className="text-3xl">{emoji}</span>
      <span className="font-extrabold leading-tight">{label}</span>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </>
  );
  const cls = "press flex min-h-28 flex-col items-start justify-between gap-1 rounded-3xl border border-line bg-surface p-4 text-left shadow-soft";
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}
