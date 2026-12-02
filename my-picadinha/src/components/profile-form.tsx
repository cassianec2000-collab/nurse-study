"use client";
/** Campos do perfil, usados no primeiro cadastro (em 3 passos) e na tela de perfil. */
import { DIAS, DOSES, DURACOES, fmtDose, isUnregisteredBrand } from "@/lib/tratamento";
import type { Objetivo, Profile } from "@/lib/types";
import { Card, Choice, Field, Input, Notice, Select } from "./ui";

export const ANVISA_WARNING = "Este produto não tem registro na Anvisa. Converse com seu médico, tá? 💜";

type Props = { value: Profile; onChange: (p: Profile) => void; groups?: ("voce" | "tratamento" | "picadinha")[] };

const numOrNull = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() === "" || !Number.isFinite(n) ? null : n;
};

export function profileProblems(p: Profile, group?: "voce" | "tratamento" | "picadinha"): string[] {
  const out: string[] = [];
  if (!group || group === "voce") {
    if (!p.nickname.trim()) out.push("Conta pra gente como quer ser chamada 💜");
    if (p.age == null) out.push("Preencha sua idade.");
    else if (p.age < 18) out.push("O My Picadinha é só para maiores de 18 anos.");
    if (p.height_cm != null && (p.height_cm < 120 || p.height_cm > 230)) out.push("Confere a altura (em centímetros, ex.: 165).");
  }
  if (!group || group === "tratamento") {
    if (p.start_weight != null && (p.start_weight < 30 || p.start_weight > 350)) out.push("Confere o peso inicial (em kg).");
    if (p.goal_weight != null && (p.goal_weight < 30 || p.goal_weight > 350)) out.push("Confere o peso meta (em kg).");
    if (!p.medication.trim()) out.push("Escreva o nome do medicamento.");
  }
  return out;
}

export function ProfileFields({ value: p, onChange, groups = ["voce", "tratamento", "picadinha"] }: Props) {
  const set = (patch: Partial<Profile>) => onChange({ ...p, ...patch });
  const isMounjaro = p.medication === "Mounjaro";
  const customDuration = p.duration_months != null && !DURACOES.some((d) => d.value === p.duration_months);

  return (
    <div className="space-y-4">
      {groups.includes("voce") && (
        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold">Sobre você 🌸</h2>
          <Field label="Nome ou apelido">
            <Input value={p.nickname} onChange={(e) => set({ nickname: e.target.value })} placeholder="Como você gosta de ser chamada?" maxLength={40} autoComplete="nickname" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Idade">
              <Input inputMode="numeric" value={p.age ?? ""} onChange={(e) => set({ age: numOrNull(e.target.value) })} placeholder="anos" />
            </Field>
            <Field label="Altura (cm)">
              <Input inputMode="numeric" value={p.height_cm ?? ""} onChange={(e) => set({ height_cm: numOrNull(e.target.value) })} placeholder="165" />
            </Field>
          </div>
          {p.age != null && p.age < 18 && <Notice tone="rose">O My Picadinha é só para maiores de 18 anos.</Notice>}
          <Field label="Seu objetivo">
            <Choice<Objetivo>
              value={p.objective}
              onChange={(v) => set({ objective: v })}
              options={[
                { value: "emagrecer", label: "Emagrecer" },
                { value: "diabetes", label: "Diabetes tipo 2" },
                { value: "ambos", label: "Os dois" },
              ]}
            />
          </Field>
        </Card>
      )}

      {groups.includes("tratamento") && (
        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold">Seu tratamento 🌿</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Peso inicial (kg)">
              <Input inputMode="decimal" value={p.start_weight ?? ""} onChange={(e) => set({ start_weight: numOrNull(e.target.value) })} placeholder="85,5" />
            </Field>
            <Field label="Peso meta (kg)">
              <Input inputMode="decimal" value={p.goal_weight ?? ""} onChange={(e) => set({ goal_weight: numOrNull(e.target.value) })} placeholder="68" />
            </Field>
          </div>
          <Field label="Início do tratamento">
            <Input type="date" value={p.start_date ?? ""} onChange={(e) => set({ start_date: e.target.value || null })} />
          </Field>
          <Field label="Duração (como o médico orientou)">
            <Select
              value={customDuration ? "outro" : String(p.duration_months ?? "continuo")}
              onChange={(e) => {
                const v = e.target.value;
                set({ duration_months: v === "continuo" ? null : v === "outro" ? 6 : Number(v) });
              }}
            >
              {DURACOES.map((d) => (
                <option key={d.label} value={d.value ?? "continuo"}>
                  {d.label}
                </option>
              ))}
              <option value="outro">Outro número de meses</option>
            </Select>
          </Field>
          {customDuration && (
            <Field label="Quantos meses?">
              <Input inputMode="numeric" value={p.duration_months ?? ""} onChange={(e) => set({ duration_months: numOrNull(e.target.value) ?? 1 })} />
            </Field>
          )}
          <Field label="Medicamento">
            <Choice
              cols={2}
              value={isMounjaro ? "m" : "o"}
              onChange={(v) => set({ medication: v === "m" ? "Mounjaro" : "" })}
              options={[
                { value: "m", label: "Mounjaro" },
                { value: "o", label: "Outro" },
              ]}
            />
          </Field>
          {!isMounjaro && (
            <Field label="Qual?">
              <Input value={p.medication} onChange={(e) => set({ medication: e.target.value })} placeholder="Nome do medicamento" maxLength={60} />
            </Field>
          )}
          {isUnregisteredBrand(p.medication) && <Notice tone="sun">{ANVISA_WARNING}</Notice>}
        </Card>
      )}

      {groups.includes("picadinha") && (
        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold">Sua picadinha 💉</h2>
          <Field label="Dia da semana">
            <Choice
              cols={4}
              value={p.injection_weekday}
              onChange={(v) => set({ injection_weekday: v })}
              options={DIAS.map((d, i) => ({ value: i, label: d.slice(0, 3) }))}
            />
          </Field>
          <Field label="Horário">
            <Input type="time" value={p.injection_time} onChange={(e) => set({ injection_time: e.target.value || "20:00" })} />
          </Field>
          <Field label="Dose atual">
            <Choice cols={3} value={p.current_dose} onChange={(v) => set({ current_dose: v })} options={DOSES.map((d) => ({ value: d as number, label: fmtDose(d) }))} />
          </Field>
        </Card>
      )}
    </div>
  );
}
