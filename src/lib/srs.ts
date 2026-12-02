/**
 * REPETIÇÃO ESPAÇADA (algoritmo SM-2 simplificado)
 * Cartões fáceis voltam cada vez mais tarde; os que você erra voltam logo.
 */
import { addDays } from "./study";

export type Grade = "errei" | "dificil" | "facil";
export type CardState = { ease: number; interval_days: number; repetitions: number };

export function review(card: CardState, grade: Grade, today: string): CardState & { due_date: string } {
  let { ease, interval_days, repetitions } = card;
  if (grade === "errei") {
    repetitions = 0;
    interval_days = 0; // volta hoje mesmo
    ease = Math.max(1.3, ease - 0.2);
  } else {
    repetitions += 1;
    const quality = grade === "facil" ? 5 : 3;
    ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    if (repetitions === 1) interval_days = grade === "facil" ? 3 : 1;
    else if (repetitions === 2) interval_days = grade === "facil" ? 6 : 3;
    else interval_days = Math.round(interval_days * (grade === "facil" ? ease : 1.2));
  }
  interval_days = Math.min(interval_days, 180);
  return { ease: Math.round(ease * 100) / 100, interval_days, repetitions, due_date: addDays(today, interval_days) };
}

/** Texto do botão: "volta hoje", "em 3 dias"... */
export function nextLabel(card: CardState, grade: Grade): string {
  const d = review(card, grade, "2026-01-01").interval_days;
  if (d === 0) return "volta hoje";
  if (d === 1) return "amanhã";
  return `em ${d} dias`;
}
