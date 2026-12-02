/**
 * Regras do tratamento: semanas da jornada, próxima picadinha, dose esquecida,
 * rodízio dos locais e linha do tempo das doses. Tudo testado em tratamento.test.ts.
 */
import type { Injection, LocalAplicacao, Profile, WeightEntry } from "./types";

export const DOSES = [2.5, 5, 7.5, 10, 12.5, 15] as const;
export const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;
export const DURACOES: { label: string; value: number | null }[] = [
  { label: "12 meses", value: 12 },
  { label: "13 meses", value: 13 },
  { label: "18 meses", value: 18 },
  { label: "24 meses", value: 24 },
  { label: "Contínuo", value: null },
];

const DAY = 86_400_000;

/* ---------------- formatos ---------------- */

export function fmtNum(n: number | null | undefined, digits = 1): string {
  if (n == null || Number.isNaN(n)) return "–";
  return n.toLocaleString("pt-BR", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}
/** Primeira letra maiúscula (só a primeira: "Dezembro de 2026") */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const fmtDose = (mg: number | null | undefined) => (mg == null ? "–" : `${fmtNum(mg, 1)} mg`);
export const fmtKg = (kg: number | null | undefined) => (kg == null ? "–" : `${fmtNum(kg, 1)} kg`);

/** Data local no formato AAAA-MM-DD */
export function isoDate(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
/** Lê "AAAA-MM-DD" como meia-noite local (evita o bug de fuso do new Date("AAAA-MM-DD")) */
export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function fmtDate(s: string | Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }): string {
  const d = typeof s === "string" ? (s.length === 10 ? parseDate(s) : new Date(s)) : s;
  return d.toLocaleDateString("pt-BR", opts).replace(".", "");
}
export function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);
}

/* ---------------- jornada ---------------- */

/** Total de semanas do tratamento (13 meses → 56 semanas). null = contínuo. */
export function totalWeeks(months: number | null): number | null {
  if (!months) return null;
  return Math.floor((months * 365.25) / 12 / 7);
}

/** Semana atual da jornada (começa na semana 1). null antes do início. */
export function currentWeek(startDate: string | null, today: Date = new Date()): number | null {
  if (!startDate) return null;
  const diff = daysBetween(parseDate(startDate), today);
  if (diff < 0) return null;
  return Math.floor(diff / 7) + 1;
}

export function journeyLabel(p: Pick<Profile, "start_date" | "duration_months">, today = new Date()): string {
  const week = currentWeek(p.start_date, today);
  if (week == null) {
    if (!p.start_date) return "Sua jornada começa quando você quiser 💜";
    const d = daysBetween(today, parseDate(p.start_date));
    return d === 1 ? "Sua jornada começa amanhã ✨" : `Sua jornada começa em ${d} dias ✨`;
  }
  const total = totalWeeks(p.duration_months);
  return total ? `Semana ${week} de ${total} da sua jornada` : `Semana ${week} da sua jornada`;
}

/* ---------------- próxima picadinha ---------------- */

function atTime(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h || 0, m || 0);
}

/** Dia marcado mais recente (hoje, se hoje for o dia) */
export function lastScheduledDay(weekday: number, now: Date): Date {
  const today = startOfDay(now);
  const back = (today.getDay() - weekday + 7) % 7;
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
}

export type DoseStatus =
  | { kind: "antes"; next: Date } // tratamento ainda não começou
  | { kind: "hoje"; next: Date; dose: number } // hoje é o dia e ainda não registrou
  | { kind: "feita"; next: Date; last: Injection } // registrada nesta semana
  | { kind: "esquecida"; scheduled: Date; next: Date; hoursUntilNext: number; aplicarAgora: boolean };

/**
 * Decide como está a picadinha da semana.
 * Esquecida: se faltam 4 dias (96 h) ou mais para a próxima → aplicar assim que lembrar;
 * se faltam menos → pular e seguir no dia de sempre.
 */
export function doseStatus(
  p: Pick<Profile, "injection_weekday" | "injection_time" | "current_dose" | "start_date">,
  injections: Pick<Injection, "taken_at" | "dose_mg" | "id" | "site" | "notes" | "user_id">[],
  now: Date = new Date(),
): DoseStatus {
  const sched = lastScheduledDay(p.injection_weekday, now);
  const nextSched = new Date(sched.getFullYear(), sched.getMonth(), sched.getDate() + 7);
  const start = p.start_date ? parseDate(p.start_date) : null;

  // Primeira picadinha: o primeiro dia marcado a partir do início do tratamento
  const sorted = [...injections].sort((a, b) => b.taken_at.localeCompare(a.taken_at));
  const last = sorted[0];
  if (start && !last) {
    const first = new Date(start.getFullYear(), start.getMonth(), start.getDate() + ((p.injection_weekday - start.getDay() + 7) % 7));
    if (startOfDay(now) < first) return { kind: "antes", next: atTime(first, p.injection_time) };
  }

  // Vale como "picadinha desta semana" o que foi aplicado a partir de 3 dias antes do dia marcado
  const windowStart = new Date(sched.getTime() - 3 * DAY);
  if (last && new Date(last.taken_at) >= windowStart) {
    return { kind: "feita", next: atTime(nextSched, p.injection_time), last: last as Injection };
  }
  if (daysBetween(sched, now) === 0) return { kind: "hoje", next: atTime(sched, p.injection_time), dose: p.current_dose };

  const next = atTime(nextSched, p.injection_time);
  const hoursUntilNext = (next.getTime() - now.getTime()) / 3_600_000;
  return { kind: "esquecida", scheduled: atTime(sched, p.injection_time), next, hoursUntilNext, aplicarAgora: hoursUntilNext >= 96 };
}

export function countdownLabel(next: Date, now = new Date()): string {
  const d = daysBetween(now, next);
  if (d <= 0) return "hoje";
  if (d === 1) return "amanhã";
  return `em ${d} dias`;
}

/* ---------------- locais de aplicação ---------------- */

export const LOCAIS: { id: LocalAplicacao; nome: string; curto: string }[] = [
  { id: "barriga-esq", nome: "Barriga (lado esquerdo)", curto: "Barriga esq." },
  { id: "barriga-dir", nome: "Barriga (lado direito)", curto: "Barriga dir." },
  { id: "coxa-esq", nome: "Coxa esquerda", curto: "Coxa esq." },
  { id: "coxa-dir", nome: "Coxa direita", curto: "Coxa dir." },
  { id: "braco-esq", nome: "Braço esquerdo", curto: "Braço esq." },
  { id: "braco-dir", nome: "Braço direito", curto: "Braço dir." },
];
export const localNome = (id: string) => LOCAIS.find((l) => l.id === id)?.nome ?? id;

/** Sugere o local usado há mais tempo (nunca repete o último) */
export function suggestSite(injections: Pick<Injection, "site" | "taken_at">[]): LocalAplicacao {
  const lastUse = new Map<string, string>();
  for (const i of injections) if ((lastUse.get(i.site) ?? "") < i.taken_at) lastUse.set(i.site, i.taken_at);
  let best = LOCAIS[0].id;
  let bestAt = "￿";
  for (const l of LOCAIS) {
    const at = lastUse.get(l.id) ?? "";
    if (at < bestAt) {
      best = l.id;
      bestAt = at;
    }
  }
  return best;
}

/* ---------------- doses ---------------- */

export type DosePhase = { dose: number; start: string; end: string; weeks: number; current: boolean };

/** Agrupa as picadinhas em fases: "2,5 mg por 4 semanas → 5 mg por 3 semanas" */
export function doseTimeline(injections: Pick<Injection, "dose_mg" | "taken_at">[]): DosePhase[] {
  const sorted = [...injections].sort((a, b) => a.taken_at.localeCompare(b.taken_at));
  const phases: DosePhase[] = [];
  for (const i of sorted) {
    const cur = phases.at(-1);
    if (cur && cur.dose === i.dose_mg) {
      cur.end = i.taken_at;
      cur.weeks += 1;
    } else phases.push({ dose: i.dose_mg, start: i.taken_at, end: i.taken_at, weeks: 1, current: false });
  }
  if (phases.length) phases[phases.length - 1].current = true;
  return phases;
}

export function timelineText(phases: DosePhase[]): string {
  return phases.map((f) => `${fmtDose(f.dose)} por ${f.weeks} ${f.weeks === 1 ? "semana" : "semanas"}${f.current ? " (atual)" : ""}`).join(" → ");
}

/** Informação da bula: subir 2,5 mg depois de pelo menos 4 semanas na mesma dose, até 15 mg */
export function bulaNextStep(currentDose: number, weeksOnDose: number): { proxima: number | null; semanasFaltando: number } {
  if (currentDose >= 15) return { proxima: null, semanasFaltando: 0 };
  return { proxima: Math.min(15, currentDose + 2.5), semanasFaltando: Math.max(0, 4 - weeksOnDose) };
}

/* ---------------- medicamento ---------------- */

/** Marcas sem registro na Anvisa (lista do app). Comparação sem acento, maiúsculas ou espaços. */
export const SEM_REGISTRO = ["TG", "Lipoless", "Synedica", "Tirzec", "Gluconex", "Tirzedral", "Slimex", "T36"];
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function isUnregisteredBrand(name: string): boolean {
  const words = norm(name);
  if (!words) return false;
  const joined = words.replace(/ /g, "");
  return SEM_REGISTRO.some((b) => {
    const nb = norm(b).replace(/ /g, "");
    // marcas curtas (TG, T36) precisam ser a palavra inteira; as longas podem estar dentro do texto
    return nb.length <= 3 ? words.split(" ").includes(nb) : joined.includes(nb);
  });
}

/* ---------------- peso ---------------- */

export function bmi(weight: number | null | undefined, heightCm: number | null | undefined): number | null {
  if (!weight || !heightCm) return null;
  const m = heightCm / 100;
  return weight / (m * m);
}

export function latestWeight(entries: WeightEntry[], fallback: number | null = null): number | null {
  const w = entries.filter((e) => e.weight_kg != null).sort((a, b) => b.date.localeCompare(a.date))[0];
  return w?.weight_kg ?? fallback;
}

/** Medida mais próxima de uma data (para mostrar o peso/cintura de cada foto) */
export function nearestEntry(entries: WeightEntry[], date: string, field: "weight_kg" | "waist_cm"): number | null {
  const target = parseDate(date).getTime();
  let best: WeightEntry | null = null;
  let bestDiff = Infinity;
  for (const e of entries) {
    if (e[field] == null) continue;
    const diff = Math.abs(parseDate(e.date).getTime() - target);
    if (diff < bestDiff) {
      best = e;
      bestDiff = diff;
    }
  }
  return bestDiff <= 10 * DAY ? (best?.[field] ?? null) : null;
}

/* ---------------- carinho ---------------- */

export function greeting(name: string, now = new Date()): string {
  const h = now.getHours();
  const first = name.trim().split(/\s+/)[0] || "linda";
  if (h < 5) return `Boa madrugada, ${first} 🌙`;
  if (h < 12) return `Bom dia, ${first}! ☀️`;
  if (h < 18) return `Boa tarde, ${first}! 🌷`;
  return `Boa noite, ${first}! 🌙`;
}

const FRASES = [
  "Cada semana é um passinho. Você está indo lindamente 💜",
  "Seu corpo agradece cada cuidado que você tem com ele 🌿",
  "Não é sobre perfeição, é sobre constância. E você está aqui! ✨",
  "Beba uma aguinha agora, tá? 💧",
  "Proteína em cada refeição ajuda a cuidar dos seus músculos 💪",
  "Comparar só com você mesma: a sua melhor versão é o seu caminho 🌸",
  "Dia difícil? Tudo bem. Amanhã é um novo dia, e eu estou aqui 🤍",
  "Coma devagar e pare quando sentir que está bom. Seu corpo sabe 🍃",
];
export function fraseDoDia(now = new Date()): string {
  const n = Math.floor(startOfDay(now).getTime() / DAY);
  return FRASES[((n % FRASES.length) + FRASES.length) % FRASES.length];
}

/* ---------------- comparação de fotos ---------------- */

/** "−8,5 kg e −12 cm de cintura em 16 semanas 💚" (nunca fala de ganho de forma negativa) */
export function compareSummary(o: { days: number; weightBefore: number | null; weightAfter: number | null; waistBefore: number | null; waistAfter: number | null }): string {
  const weeks = Math.max(0, Math.round(o.days / 7));
  const periodo = weeks >= 1 ? `${weeks} ${weeks === 1 ? "semana" : "semanas"}` : `${o.days} ${o.days === 1 ? "dia" : "dias"}`;
  const parts: string[] = [];
  if (o.weightBefore != null && o.weightAfter != null && o.weightBefore - o.weightAfter >= 0.1) parts.push(`−${fmtNum(o.weightBefore - o.weightAfter)} kg`);
  if (o.waistBefore != null && o.waistAfter != null && o.waistBefore - o.waistAfter >= 0.5) parts.push(`−${fmtNum(o.waistBefore - o.waistAfter, 0)} cm de cintura`);
  if (!parts.length) return `${periodo} de jornada e muito cuidado com você 💜`;
  return `${parts.join(" e ")} em ${periodo} 💚`;
}
