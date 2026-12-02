"use client";
/** "Meus Pratos": foto do prato + avaliação carinhosa da IA. */
import { useEffect, useMemo, useState } from "react";
import { mealsOn } from "@/lib/hoje";
import { shrink, toDataUrl } from "@/lib/imagem";
import { REFEICOES, SELOS, guessMeal, proteinGoal, refeicaoNome } from "@/lib/prato";
import { newId, useStore } from "@/lib/store";
import { cap, fmtDate, fmtNum, fmtTime, isoDate } from "@/lib/tratamento";
import type { Meal, PlateAnalysis, Refeicao } from "@/lib/types";
import { PickImage } from "../camera";
import { Button, Card, Choice, Empty, Field, Notice, Sheet, TextArea, toast } from "../ui";
import { Photo } from "./photo";

export function PlateCard({ a, compact }: { a: PlateAnalysis; compact?: boolean }) {
  const selo = SELOS[a.selo];
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-2xl px-4 py-3" style={{ background: selo.fundo, color: selo.cor }}>
        <span className="text-3xl font-extrabold tabular-nums">{fmtNum(a.nota)}</span>
        <div className="leading-tight">
          <p className="text-xs font-bold uppercase">nota do prato</p>
          <p className="font-extrabold">
            {selo.emoji} {selo.texto}
          </p>
        </div>
      </div>
      {!compact && a.elogio && <p className="font-semibold">{a.elogio}</p>}
      <p className="text-sm">
        <b>No prato:</b> {a.itens}
        {a.porcao ? ` · ${a.porcao}` : ""}
      </p>
      <div className="grid grid-cols-5 gap-1 text-center">
        {[
          ["Proteína", `${fmtNum(a.proteina_g, 0)}g`, "💪"],
          ["Calorias", `${a.calorias}`, "🔥"],
          ["Carbo", `${fmtNum(a.carboidratos_g, 0)}g`, "🍚"],
          ["Gordura", `${fmtNum(a.gorduras_g, 0)}g`, "🥑"],
          ["Fibras", `${fmtNum(a.fibras_g, 0)}g`, "🥦"],
        ].map(([l, v, e]) => (
          <div key={l} className="rounded-xl bg-surface-2 px-1 py-2">
            <div className="text-lg">{e}</div>
            <div className="text-sm font-extrabold">{v}</div>
            <div className="text-[10px] font-bold text-muted">{l}</div>
          </div>
        ))}
      </div>
      {!compact && a.dicas.length > 0 && (
        <ul className="space-y-1.5">
          {a.dicas.map((d, i) => (
            <li key={i} className="rounded-2xl bg-lilac-soft px-3 py-2 text-sm">
              💡 {d}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">Valores aproximados, estimados pela foto. Não substitui a orientação do seu médico ou nutricionista 💜{a.demo ? " (exemplo do modo demonstração)" : ""}</p>
    </div>
  );
}

async function analyze(blob: Blob, meal: Refeicao, note: string, objective: string, token: string | null): Promise<PlateAnalysis> {
  const res = await fetch("/api/prato", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ image: await toDataUrl(blob, 1024), meal, note, objective }),
  });
  const json = (await res.json().catch(() => ({}))) as { analysis?: PlateAnalysis; error?: string };
  if (!res.ok || !json.analysis) throw new Error(json.error ?? "A IA não respondeu agora. Tente de novo 💜");
  return json.analysis;
}

function NewMeal({ file, onDone }: { file: Blob; onDone: () => void }) {
  const store = useStore();
  const p = store.data.profile!;
  const [meal, setMeal] = useState<Refeicao>(guessMeal());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PlateAnalysis | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    const u = URL.createObjectURL(file);
    setPreview(u); // eslint-disable-line react-hooks/set-state-in-effect -- endereço temporário da prévia
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const save = async (analysis: PlateAnalysis | null) => {
    const id = newId();
    const path = `${store.userId}/pratos/${id}.jpg`;
    await store.saveFile(path, await shrink(file, 1280, 0.8));
    store.upsert("meals", { id, user_id: store.userId, eaten_at: new Date().toISOString(), meal_type: meal, note: note.trim() || null, path, analysis });
  };

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!navigator.onLine) {
        await save(null);
        toast("Sem internet: guardei o prato e a IA avalia depois 💜");
        onDone();
        return;
      }
      const a = await analyze(file, meal, note, p.objective, await store.accessToken());
      setResult(a);
      await save(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <div className="space-y-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- prévia local */}
        {preview && <img src={preview} alt="Seu prato" className="aspect-square w-full rounded-3xl object-cover" />}
        <PlateCard a={result} />
        <Button big className="w-full" onClick={onDone}>
          Obrigada! 💜
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- prévia local */}
      {preview && <img src={preview} alt="Seu prato" className="aspect-square w-full rounded-3xl object-cover" />}
      <Field label="Qual refeição?">
        <Choice value={meal} onChange={setMeal} options={REFEICOES.map((r) => ({ value: r.id, label: `${r.emoji} ${r.nome}` }))} cols={2} />
      </Field>
      <Field label="Anotação (opcional)">
        <TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: comi só metade, o arroz era integral" maxLength={300} />
      </Field>
      {error && <Notice tone="rose">{error}</Notice>}
      <Button big className="w-full" onClick={send} disabled={busy}>
        {busy ? "A IA está olhando seu prato… 🔍" : "Avaliar meu prato 🤖"}
      </Button>
      {error && (
        <Button
          variant="soft"
          className="w-full"
          onClick={async () => {
            await save(null);
            toast("Prato guardado 💜");
            onDone();
          }}
        >
          Guardar sem avaliação
        </Button>
      )}
    </div>
  );
}

export function Pratos({ startNew }: { startNew: boolean }) {
  const store = useStore();
  const p = store.data.profile!;
  const [file, setFile] = useState<Blob | null>(null);
  const [open, setOpen] = useState<Meal | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const days = useMemo(() => {
    const set = [...new Set(store.data.meals.map((m) => isoDate(new Date(m.eaten_at))))].sort().reverse();
    return set.slice(0, 14);
  }, [store.data.meals]);
  const today = mealsOn(store.data);
  const protein = today.reduce((s, m) => s + (m.analysis?.proteina_g ?? 0), 0);
  const goal = proteinGoal(p.goal_weight, p.protein_goal_g);

  const reanalyze = async (m: Meal) => {
    if (!m.path) return;
    setBusyId(m.id);
    try {
      const blob = await fetch((await store.fileUrl(m.path))!).then((r) => r.blob());
      const a = await analyze(blob, m.meal_type, m.note ?? "", p.objective, await store.accessToken());
      store.upsert("meals", { ...m, analysis: a });
      setOpen({ ...m, analysis: a });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não deu agora 😕");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <PickImage onPick={setFile} capture variant="aqua" className={`min-h-20 w-full text-xl ${startNew ? "ring-4 ring-lilac/50" : ""}`}>
        📷 Fotografar meu prato
      </PickImage>
      <PickImage onPick={setFile} className="w-full">
        🖼️ Escolher da galeria
      </PickImage>

      <Card tone="lilac">
        <p className="font-extrabold text-lilac-strong">Hoje: {today.length} {today.length === 1 ? "prato" : "pratos"} · {fmtNum(protein, 0)} g de proteína</p>
        <p className="text-sm">Sugestão: cerca de {goal} g de proteína por dia, divididos nas refeições (confirme com sua nutri) 💪</p>
      </Card>

      {days.length === 0 ? (
        <Empty emoji="🍽️" text="Fotografe seu prato e receba uma avaliação carinhosa, pensada para quem usa tirzepatida." />
      ) : (
        days.map((day) => (
          <section key={day}>
            <h3 className="mb-2 font-extrabold text-muted">{day === isoDate() ? "Hoje" : cap(fmtDate(day, { weekday: "long", day: "numeric", month: "short" }))}</h3>
            <div className="space-y-2">
              {mealsOn(store.data, day).map((m) => (
                <button key={m.id} type="button" onClick={() => setOpen(m)} className="press flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-2 text-left shadow-soft">
                  <Photo path={m.path} alt={refeicaoNome(m.meal_type)} className="h-16 w-16 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold">
                      {REFEICOES.find((r) => r.id === m.meal_type)?.emoji} {refeicaoNome(m.meal_type)} <span className="font-normal text-muted">· {fmtTime(m.eaten_at)}</span>
                    </p>
                    <p className="truncate text-sm text-muted">{m.analysis ? m.analysis.itens : "aguardando avaliação"}</p>
                  </div>
                  {m.analysis ? (
                    <span className="rounded-full px-2.5 py-1 text-sm font-extrabold" style={{ background: SELOS[m.analysis.selo].fundo, color: SELOS[m.analysis.selo].cor }}>
                      {SELOS[m.analysis.selo].emoji} {fmtNum(m.analysis.nota)}
                    </span>
                  ) : (
                    <span className="text-xl">⏳</span>
                  )}
                </button>
              ))}
            </div>
          </section>
        ))
      )}

      <Sheet open={!!file} onClose={() => setFile(null)} title="Meu prato 🍽️">
        {file && <NewMeal file={file} onDone={() => setFile(null)} />}
      </Sheet>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? `${refeicaoNome(open.meal_type)} · ${fmtTime(open.eaten_at)}` : ""}>
        {open && (
          <div className="space-y-4">
            <Photo path={open.path} alt="Prato" className="aspect-square w-full rounded-3xl" />
            {open.note && <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm">📝 {open.note}</p>}
            {open.analysis ? (
              <PlateCard a={open.analysis} />
            ) : (
              <Button big className="w-full" disabled={busyId === open.id || !store.online} onClick={() => reanalyze(open)}>
                {busyId === open.id ? "Avaliando… 🔍" : store.online ? "Avaliar agora 🤖" : "Avalio quando tiver internet"}
              </Button>
            )}
            <Button
              variant="danger"
              className="w-full"
              onClick={() => {
                if (!confirm("Apagar este prato?")) return;
                store.remove("meals", open.id);
                if (open.path) store.removeFile(open.path);
                setOpen(null);
              }}
            >
              Apagar
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
