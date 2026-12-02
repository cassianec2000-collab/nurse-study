"use client";
import { useState } from "react";
import { Back } from "@/components/back";
import { Button, Card, Empty, Field, Input, PageTitle, Sheet, cx, toast } from "@/components/ui";
import { supplements, vitaminCheck } from "@/lib/hoje";
import { SUPLEMENTOS_SUGERIDOS } from "@/lib/saude";
import { newId, useStore } from "@/lib/store";
import { isoDate } from "@/lib/tratamento";

export default function Vitaminas() {
  const store = useStore();
  const list = supplements(store.data);
  const check = vitaminCheck(store.data);
  const done = (check?.data.feitos as string[]) ?? [];
  const [adding, setAdding] = useState(false);
  const [nome, setNome] = useState("");
  const [quando, setQuando] = useState("");

  // últimos 7 dias: quantos tomou
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const day = isoDate(d);
    const c = vitaminCheck(store.data, day);
    return { day, n: ((c?.data.feitos as string[]) ?? []).filter((id) => list.some((s) => s.id === id)).length, label: d.toLocaleDateString("pt-BR", { weekday: "narrow" }) };
  });

  const toggle = (id: string) => {
    const feitos = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    store.upsert("entries", { id: check?.id ?? newId(), user_id: store.userId, kind: "vitamina", date: isoDate(), data: { feitos } });
    if (!done.includes(id) && feitos.length === list.length) toast("Todas tomadas hoje! 🌟");
  };

  const add = () => {
    if (!nome.trim()) return;
    store.upsert("entries", { id: newId(), user_id: store.userId, kind: "suplemento", date: isoDate(), data: { nome: nome.trim(), quando: quando.trim() } });
    setNome("");
    setQuando("");
    setAdding(false);
  };

  return (
    <div className="space-y-4">
      <Back />
      <PageTitle emoji="💊" title="Vitaminas" subtitle="Marque o que já tomou hoje" action={<Button onClick={() => setAdding(true)}>+ Adicionar</Button>} />

      {list.length === 0 ? (
        <Empty emoji="💊" text="Cadastre as vitaminas e suplementos que seu médico indicou.">
          <Button onClick={() => setAdding(true)}>Adicionar a primeira</Button>
        </Empty>
      ) : (
        <div className="space-y-2">
          {list.map((s) => {
            const ok = done.includes(s.id);
            return (
              <div key={s.id} className={cx("flex items-center gap-3 rounded-3xl border p-3 shadow-soft", ok ? "border-transparent bg-mint" : "border-line bg-surface")}>
                <button type="button" onClick={() => toggle(s.id)} className="press flex flex-1 items-center gap-3 text-left" aria-pressed={ok}>
                  <span className={cx("grid h-12 w-12 place-items-center rounded-2xl text-2xl", ok ? "bg-surface" : "bg-surface-2")}>{ok ? "✅" : "💊"}</span>
                  <span>
                    <span className="block text-lg font-extrabold">{s.nome}</span>
                    {s.quando && <span className="block text-sm text-muted">{s.quando}</span>}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Remover ${s.nome}`}
                  className="press p-2 text-muted"
                  onClick={() => {
                    if (!confirm(`Remover ${s.nome} da lista?`)) return;
                    const e = store.data.entries.find((x) => x.id === s.id)!;
                    store.upsert("entries", { ...e, data: { ...e.data, arquivado: true } });
                  }}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}

      {list.length > 0 && (
        <Card>
          <h2 className="mb-2 font-extrabold">Últimos 7 dias</h2>
          <div className="grid grid-cols-7 gap-1 text-center">
            {days.map((d) => (
              <div key={d.day}>
                <div className={cx("mx-auto grid h-10 w-10 place-items-center rounded-full text-sm font-extrabold", d.n >= list.length ? "bg-aqua text-on-accent" : d.n > 0 ? "bg-aqua-soft" : "bg-surface-2 text-muted")}>{d.n}</div>
                <div className="mt-1 text-xs font-bold uppercase text-muted">{d.label}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Nova vitamina 💊">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {SUPLEMENTOS_SUGERIDOS.map((s) => (
              <button key={s} type="button" onClick={() => setNome(s)} className={cx("press rounded-full border px-3 py-1.5 text-sm font-bold", nome === s ? "border-lilac bg-lilac-soft" : "border-line bg-surface")}>
                {s}
              </button>
            ))}
          </div>
          <Field label="Nome">
            <Input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} />
          </Field>
          <Field label="Quando / como tomar (opcional)">
            <Input value={quando} onChange={(e) => setQuando(e.target.value)} placeholder="Ex.: 1 cápsula no almoço" maxLength={80} />
          </Field>
          <Button big className="w-full" onClick={add} disabled={!nome.trim()}>
            Adicionar
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
