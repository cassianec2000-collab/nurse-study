/** Somas do dia: água, proteína dos pratos e vitaminas marcadas. */
import type { Data } from "./store";
import { isoDate } from "./tratamento";

export function waterToday(d: Data, day = isoDate()): number {
  return d.entries.filter((e) => e.kind === "agua" && e.date === day).reduce((s, e) => s + Number(e.data.ml ?? 0), 0);
}

export function mealsOn(d: Data, day = isoDate()) {
  return d.meals.filter((m) => isoDate(new Date(m.eaten_at)) === day).sort((a, b) => a.eaten_at.localeCompare(b.eaten_at));
}

export function proteinToday(d: Data, day = isoDate()): number {
  return Math.round(mealsOn(d, day).reduce((s, m) => s + (m.analysis?.proteina_g ?? 0), 0));
}

export function supplements(d: Data): { id: string; nome: string; quando: string }[] {
  return d.entries
    .filter((e) => e.kind === "suplemento" && !e.data.arquivado)
    .map((e) => ({ id: e.id, nome: String(e.data.nome ?? ""), quando: String(e.data.quando ?? "") }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}

/** Vitaminas marcadas hoje: registro "vitamina" com data.feitos = [ids] */
export function vitaminCheck(d: Data, day = isoDate()) {
  return d.entries.find((e) => e.kind === "vitamina" && e.date === day) ?? null;
}
