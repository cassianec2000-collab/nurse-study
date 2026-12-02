import { describe, expect, it } from "vitest";
import { buildStudyPlan } from "./planner";
import { nextLabel, review } from "./srs";

describe("cronograma automático", () => {
  const base = { today: "2026-12-02", discipline: "Farmacologia", topics: ["Antimicrobianos", "Analgésicos", "Antimicrobianos"] };
  it("planeja até a véspera e termina com revisão leve", () => {
    const plan = buildStudyPlan({ ...base, examDate: "2026-12-08" });
    const dates = [...new Set(plan.map((t) => t.task_date))];
    expect(dates[0]).toBe("2026-12-02");
    expect(dates.at(-1)).toBe("2026-12-07");
    expect(plan.at(-1)!.title).toMatch(/Revisão leve/);
    expect(plan.some((t) => /Simulado oral/.test(t.title))).toBe(true);
    expect(plan.some((t) => /banco de erros/.test(t.title))).toBe(true);
  });
  it("alterna os temas sem repetir duplicados", () => {
    const plan = buildStudyPlan({ ...base, examDate: "2026-12-12" });
    const studied = plan.filter((t) => t.title.startsWith("Estudar")).map((t) => t.title);
    expect(studied.slice(0, 3)).toEqual(["Estudar: Antimicrobianos", "Estudar: Analgésicos", "Estudar: Antimicrobianos"]);
  });
  it("sem temas, usa temas gerais da disciplina", () => {
    expect(buildStudyPlan({ ...base, topics: [], examDate: "2026-12-10" })[0].title).toMatch(/Farmacologia/);
  });
  it("prova hoje: revisão relâmpago; prova passada: nada", () => {
    expect(buildStudyPlan({ ...base, examDate: "2026-12-02" })).toHaveLength(1);
    expect(buildStudyPlan({ ...base, examDate: "2026-12-01" })).toHaveLength(0);
  });
  it("prova distante: planeja só as últimas 6 semanas", () => {
    const plan = buildStudyPlan({ ...base, examDate: "2027-06-01" });
    expect(plan[0].task_date).toBe("2027-04-17");
  });
});

describe("repetição espaçada", () => {
  const novo = { ease: 2.5, interval_days: 0, repetitions: 0 };
  it("errei: volta hoje", () => {
    expect(review(novo, "errei", "2026-12-02").due_date).toBe("2026-12-02");
  });
  it("fácil vai mais longe que difícil", () => {
    const f = review(novo, "facil", "2026-12-02");
    const d = review(novo, "dificil", "2026-12-02");
    expect(f.interval_days).toBeGreaterThan(d.interval_days);
    const f2 = review(review(f, "facil", "2026-12-05"), "facil", "2026-12-11");
    expect(f2.interval_days).toBeGreaterThan(6);
  });
  it("rótulos dos botões", () => {
    expect(nextLabel(novo, "errei")).toBe("volta hoje");
    expect(nextLabel(novo, "dificil")).toBe("amanhã");
    expect(nextLabel(novo, "facil")).toBe("em 3 dias");
  });
});
