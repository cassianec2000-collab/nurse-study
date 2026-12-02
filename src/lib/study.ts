/**
 * Funções de cálculo usadas nas telas. Elas não dependem de tela nenhuma,
 * por isso são fáceis de testar (veja study.test.ts).
 */

/** Saudação de acordo com a hora do dia */
export function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

/** Quantos dias faltam entre hoje e a data da prova (0 = é hoje) */
export function daysUntil(examDate: Date, today: Date): number {
  const a = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const b = Date.UTC(examDate.getFullYear(), examDate.getMonth(), examDate.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** Porcentagem da meta do dia já cumprida (0 a 100) */
export function goalPercent(doneMinutes: number, goalMinutes: number): number {
  if (goalMinutes <= 0) return 0;
  return Math.min(100, Math.round((doneMinutes / goalMinutes) * 100));
}

/**
 * Gotejamento de soro (fórmulas clássicas da Enfermagem):
 * - Macrogotas:  gotas/min     = volume (mL) / (tempo (h) × 3)
 * - Microgotas:  microgotas/min = volume (mL) / tempo (h)
 * Resultado arredondado para o número inteiro mais próximo, como se faz na prática.
 */
export function dripRate(volumeMl: number, hours: number, type: "macro" | "micro"): number | null {
  if (!(volumeMl > 0) || !(hours > 0)) return null;
  const raw = type === "macro" ? volumeMl / (hours * 3) : volumeMl / hours;
  return Math.round(raw);
}

/**
 * Regra de três da dose: quantos mL aspirar.
 * dose prescrita (mg) × volume da apresentação (mL) / concentração da apresentação (mg)
 * Ex.: prescrito 250 mg, frasco 500 mg em 5 mL → 2,5 mL
 */
export function doseVolume(prescribedMg: number, availableMg: number, availableMl: number): number | null {
  if (!(prescribedMg > 0) || !(availableMg > 0) || !(availableMl > 0)) return null;
  return Math.round(((prescribedMg * availableMl) / availableMg) * 100) / 100;
}

/** Formata minutos como "1h 25min" */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

/** Formata segundos como "24:59" (Pomodoro) */
export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/* ===================== Datas (horário de Brasília) ===================== */

/** Fuso usado no app inteiro, para "hoje" ser o mesmo dia do Brasil */
export const TIME_ZONE = "America/Sao_Paulo";

/** Data de hoje no Brasil no formato AAAA-MM-DD */
export function localDateString(now: Date = new Date()): string {
  // en-CA já formata como AAAA-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Soma (ou subtrai) dias de uma data AAAA-MM-DD */
export function addDays(date: string, days: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Dias entre duas datas AAAA-MM-DD (b - a) */
export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86_400_000);
}

/**
 * Sequência de dias estudados.
 * Conta para trás a partir de hoje. Se hoje ainda não estudou,
 * a sequência de ontem continua valendo (ela só quebra se passar um dia inteiro).
 */
export function computeStreak(studyDates: string[], today: string): number {
  const days = new Set(studyDates);
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Segunda-feira da semana de uma data */
export function startOfWeek(date: string): string {
  const weekday = new Date(date + "T12:00:00Z").getUTCDay(); // 0 = domingo
  return addDays(date, -((weekday + 6) % 7));
}

const WEEKDAY_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

/** Minutos estudados em cada dia da semana atual (segunda a domingo) */
export function weekMinutes(sessions: { study_date: string; minutes: number }[], today: string) {
  const monday = startOfWeek(today);
  return WEEKDAY_LABELS.map((day, i) => {
    const date = addDays(monday, i);
    const minutes = sessions.filter((s) => s.study_date === date).reduce((sum, s) => sum + s.minutes, 0);
    return { day, date, minutes, isToday: date === today, isFuture: date > today };
  });
}

/** Total de minutos de um dia */
export function minutesOn(sessions: { study_date: string; minutes: number }[], date: string): number {
  return sessions.filter((s) => s.study_date === date).reduce((sum, s) => sum + s.minutes, 0);
}
