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
