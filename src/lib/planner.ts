/**
 * CRONOGRAMA AUTOMÁTICO
 * A partir de hoje até a data da prova, distribui os temas da disciplina,
 * intercala questões e flashcards, e reserva os últimos dias para revisão.
 */
import { addDays, diffDays } from "./study";

export type PlanTask = { task_date: string; title: string; minutes: number; position: number };

const MAX_DAYS = 45; // provas muito distantes: planejamos as últimas 6 semanas

export function buildStudyPlan(opts: { today: string; examDate: string; discipline: string; topics: string[] }): PlanTask[] {
  const { today, examDate, discipline } = opts;
  const total = diffDays(today, examDate);
  if (total < 0) return [];
  if (total === 0) return [{ task_date: today, title: `Revisão relâmpago de ${discipline} com o tutor`, minutes: 20, position: 0 }];

  const topics = [...new Set(opts.topics.map((t) => t.trim()).filter(Boolean))];
  const studyTopics = topics.length ? topics : [`Conceitos principais de ${discipline}`, `Cuidados de enfermagem em ${discipline}`, `Pontos que mais caem em ${discipline}`];
  const start = total > MAX_DAYS ? addDays(examDate, -MAX_DAYS) : today;
  const days = diffDays(start, examDate); // dias de estudo antes da prova (o dia da prova não entra)
  const tasks: PlanTask[] = [];
  let topicIndex = 0;

  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    const left = days - i; // 1 = véspera
    const push = (title: string, minutes: number) => tasks.push({ task_date: date, title, minutes, position: tasks.filter((t) => t.task_date === date).length });

    if (left === 1) {
      push("Revisão leve dos resumos e descanso (durma bem!)", 30);
    } else if (left === 2 && days >= 3) {
      push(`Simulado oral de ${discipline} com o tutor`, 30);
    } else if (left === 3 && days >= 5) {
      push("Refazer o banco de erros", 30);
      push("Flashcards do dia", 10);
    } else {
      const topic = studyTopics[topicIndex % studyTopics.length];
      topicIndex++;
      push(`Estudar: ${topic}`, 40);
      // a cada 2 dias, questões do tema estudado; nos outros, flashcards
      push(i % 2 === 1 ? `10 questões sobre ${topic}` : "Flashcards do dia", i % 2 === 1 ? 25 : 10);
    }
  }
  return tasks;
}
