"use client";
import Link from "next/link";
import { useState } from "react";
import { Back } from "@/components/back";
import { Button, Card, Choice, Field, Input, PageTitle, toast } from "@/components/ui";
import { proteinToday, waterToday } from "@/lib/hoje";
import { proteinGoal } from "@/lib/prato";
import { DICAS_DIETA } from "@/lib/saude";
import { newId, useStore } from "@/lib/store";
import { fmtNum, isoDate } from "@/lib/tratamento";

export default function Dieta() {
  const store = useStore();
  const p = store.data.profile!;
  const water = waterToday(store.data);
  const protein = proteinToday(store.data);
  const goal = proteinGoal(p.goal_weight, p.protein_goal_g);
  const [customGoal, setCustomGoal] = useState(p.protein_goal_g ? String(p.protein_goal_g) : "");
  const cups = Math.round(p.water_goal_ml / 250);
  const drunk = Math.floor(water / 250);

  const add = (ml: number) => {
    store.upsert("entries", { id: newId(), user_id: store.userId, kind: "agua", date: isoDate(), data: { ml } });
    toast(water + ml >= p.water_goal_ml ? "Meta de água batida! 💧🎉" : `+${ml} ml 💧`);
  };
  const undo = () => {
    const last = store.data.entries.filter((e) => e.kind === "agua" && e.date === isoDate()).at(-1);
    if (last) store.remove("entries", last.id);
  };

  return (
    <div className="space-y-4">
      <Back />
      <PageTitle emoji="🥗" title="Dieta e água" subtitle="Comer bem é um carinho com você" />

      <Card tone="aqua" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold text-aqua-strong">💧 Água de hoje</h2>
          <span className="font-extrabold">
            {fmtNum(water / 1000)} / {fmtNum(p.water_goal_ml / 1000)} L
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5" aria-label={`${drunk} de ${cups} copos`}>
          {Array.from({ length: Math.max(cups, drunk) }).map((_, i) => (
            <span key={i} className={`text-2xl ${i < drunk ? "" : "opacity-25 grayscale"}`}>
              🥛
            </span>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button onClick={() => add(250)}>+ 1 copo</Button>
          <Button variant="soft" onClick={() => add(500)}>
            + 500 ml
          </Button>
          <Button variant="soft" onClick={undo} disabled={!water}>
            Desfazer
          </Button>
        </div>
        <Field label="Minha meta diária">
          <Choice cols={4} value={p.water_goal_ml} onChange={(v) => store.saveProfile({ water_goal_ml: v })} options={[1500, 2000, 2500, 3000].map((v) => ({ value: v, label: `${fmtNum(v / 1000)} L` }))} />
        </Field>
      </Card>

      <Card tone="lilac" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold text-lilac-strong">💪 Proteína de hoje</h2>
          <span className="font-extrabold">
            {protein} / {goal} g
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-surface/70">
          <div className="h-full rounded-full bg-lilac" style={{ width: `${Math.min(100, (protein / goal) * 100)}%` }} />
        </div>
        <p className="text-sm">Somada pelos pratos que você fotografou. A sugestão automática é 1,2 g por kg do seu peso meta; sua nutricionista pode indicar outra.</p>
        <Field label="Meta combinada com a nutri (g/dia)">
          <div className="flex gap-2">
            <Input inputMode="numeric" value={customGoal} onChange={(e) => setCustomGoal(e.target.value.replace(/\D/g, ""))} placeholder={`automático: ${proteinGoal(p.goal_weight, null)}`} />
            <Button
              variant="soft"
              onClick={() => {
                store.saveProfile({ protein_goal_g: customGoal ? Number(customGoal) : null });
                toast("Meta salva 💜");
              }}
            >
              Salvar
            </Button>
          </div>
        </Field>
        <Link href="/fotos?aba=pratos&novo=1" className="press block rounded-2xl bg-surface px-4 py-3 text-center font-bold">
          📷 Fotografar meu prato
        </Link>
      </Card>

      <h2 className="pt-2 text-lg font-extrabold">Dicas para quem usa tirzepatida</h2>
      <div className="space-y-3">
        {DICAS_DIETA.map((d) => (
          <Card key={d.titulo}>
            <h3 className="font-extrabold">{d.titulo}</h3>
            <p className="mt-1 text-sm">{d.texto}</p>
          </Card>
        ))}
      </div>
      <p className="text-center text-xs text-muted">Informação geral. Seu médico e sua nutricionista sabem o que é melhor para você 💜</p>
    </div>
  );
}
