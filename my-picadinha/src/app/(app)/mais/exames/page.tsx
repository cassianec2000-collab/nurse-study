"use client";
import { useMemo, useState } from "react";
import { Back } from "@/components/back";
import { Button, Card, Empty, Field, Input, PageTitle, Select, Sheet, TextArea, toast } from "@/components/ui";
import { EXAMES_COMUNS } from "@/lib/saude";
import { newId, useStore } from "@/lib/store";
import { fmtDate, isoDate } from "@/lib/tratamento";
import type { Entry } from "@/lib/types";

export default function Exames() {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const exams = store.data.entries.filter((e) => e.kind === "exame");
  const groups = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of [...exams].sort((a, b) => b.date.localeCompare(a.date))) {
      const k = String(e.data.nome);
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return [...m.entries()];
  }, [exams]);

  return (
    <div className="space-y-4">
      <Back />
      <PageTitle emoji="🧪" title="Meus exames" subtitle="Tudo organizado para a próxima consulta" action={<Button onClick={() => setOpen(true)}>+ Exame</Button>} />
      {groups.length === 0 ? (
        <Empty emoji="🧪" text="Anote os resultados dos seus exames e acompanhe como eles mudam com o tratamento.">
          <Button onClick={() => setOpen(true)}>Anotar exame</Button>
        </Empty>
      ) : (
        groups.map(([nome, list]) => (
          <Card key={nome}>
            <h2 className="font-extrabold">{nome}</h2>
            <ul className="mt-2 divide-y divide-line">
              {list.map((e, i) => {
                const prev = list[i + 1];
                const v = Number(e.data.valor);
                const pv = prev ? Number(prev.data.valor) : null;
                return (
                  <li key={e.id} className="flex items-center gap-3 py-2">
                    <div className="flex-1">
                      <p className="text-lg font-extrabold tabular-nums">
                        {String(e.data.valor).replace(".", ",")} <span className="text-sm font-bold text-muted">{String(e.data.unidade ?? "")}</span>
                        {pv != null && Number.isFinite(v) && Number.isFinite(pv) && v !== pv && <span className="ml-2 text-sm text-muted">{v < pv ? "↓" : "↑"} antes {String(prev!.data.valor).replace(".", ",")}</span>}
                      </p>
                      <p className="text-sm text-muted">
                        {fmtDate(e.date, { day: "numeric", month: "short", year: "numeric" })}
                        {e.data.obs ? ` · ${String(e.data.obs)}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Apagar"
                      className="press p-2 text-muted"
                      onClick={() => {
                        if (confirm("Apagar este resultado?")) store.remove("entries", e.id);
                      }}
                    >
                      🗑️
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))
      )}
      <p className="text-center text-xs text-muted">Quem interpreta os resultados é o seu médico 🩺</p>
      <Sheet open={open} onClose={() => setOpen(false)} title="Anotar exame 🧪">
        {open && <ExamForm onDone={() => setOpen(false)} />}
      </Sheet>
    </div>
  );
}

function ExamForm({ onDone }: { onDone: () => void }) {
  const store = useStore();
  const [preset, setPreset] = useState(EXAMES_COMUNS[0].nome);
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [unidade, setUnidade] = useState(EXAMES_COMUNS[0].unidade);
  const [date, setDate] = useState(isoDate());
  const [obs, setObs] = useState("");
  const outro = preset === "outro";
  const finalName = outro ? nome.trim() : preset;

  return (
    <div className="space-y-3">
      <Field label="Exame">
        <Select
          value={preset}
          onChange={(e) => {
            setPreset(e.target.value);
            setUnidade(EXAMES_COMUNS.find((x) => x.nome === e.target.value)?.unidade ?? "");
          }}
        >
          {EXAMES_COMUNS.map((x) => (
            <option key={x.nome}>{x.nome}</option>
          ))}
          <option value="outro">Outro…</option>
        </Select>
      </Field>
      {outro && (
        <Field label="Nome do exame">
          <Input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Resultado">
          <Input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
        </Field>
        <Field label="Unidade">
          <Input value={unidade} onChange={(e) => setUnidade(e.target.value)} maxLength={15} />
        </Field>
      </div>
      <Field label="Data do exame">
        <Input type="date" value={date} max={isoDate()} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Observação (opcional)">
        <TextArea value={obs} onChange={(e) => setObs(e.target.value)} maxLength={200} />
      </Field>
      <Button
        big
        className="w-full"
        disabled={!finalName || !valor.trim()}
        onClick={() => {
          store.upsert("entries", { id: newId(), user_id: store.userId, kind: "exame", date, data: { nome: finalName, valor: valor.trim().replace(",", "."), unidade: unidade.trim(), obs: obs.trim() || null } });
          toast("Exame anotado 🧪");
          onDone();
        }}
      >
        Salvar
      </Button>
    </div>
  );
}
