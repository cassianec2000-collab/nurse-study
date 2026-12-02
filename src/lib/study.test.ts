import { describe, expect, it } from "vitest";
import {
  addDays,
  computeStreak,
  daysUntil,
  diffDays,
  doseVolume,
  dripRate,
  formatClock,
  formatMinutes,
  goalPercent,
  greeting,
  localDateString,
  minutesOn,
  startOfWeek,
  weekMinutes,
} from "./study";
import { NAV_ITEMS, isActive } from "./navigation";

describe("greeting", () => {
  it("diz bom dia, boa tarde e boa noite", () => {
    expect(greeting(8)).toBe("Bom dia");
    expect(greeting(14)).toBe("Boa tarde");
    expect(greeting(21)).toBe("Boa noite");
    expect(greeting(2)).toBe("Boa noite");
  });
});

describe("daysUntil", () => {
  it("conta os dias até a prova", () => {
    expect(daysUntil(new Date(2026, 11, 8), new Date(2026, 11, 2, 23, 0))).toBe(6);
    expect(daysUntil(new Date(2026, 11, 2), new Date(2026, 11, 2))).toBe(0);
  });
});

describe("goalPercent", () => {
  it("calcula e limita a 100%", () => {
    expect(goalPercent(45, 60)).toBe(75);
    expect(goalPercent(90, 60)).toBe(100);
    expect(goalPercent(10, 0)).toBe(0);
  });
});

describe("dripRate (gotejamento)", () => {
  it("macrogotas: 500 mL em 8 h ≈ 21 gotas/min", () => {
    expect(dripRate(500, 8, "macro")).toBe(21);
  });
  it("microgotas: 500 mL em 8 h ≈ 63 microgotas/min", () => {
    expect(dripRate(500, 8, "micro")).toBe(63);
  });
  it("macrogotas: 1000 mL em 24 h ≈ 14 gotas/min", () => {
    expect(dripRate(1000, 24, "macro")).toBe(14);
  });
  it("recusa valores inválidos", () => {
    expect(dripRate(0, 8, "macro")).toBeNull();
    expect(dripRate(500, 0, "micro")).toBeNull();
  });
});

describe("doseVolume (regra de três)", () => {
  it("250 mg de um frasco de 500 mg/5 mL = 2,5 mL", () => {
    expect(doseVolume(250, 500, 5)).toBe(2.5);
  });
  it("recusa valores inválidos", () => {
    expect(doseVolume(250, 0, 5)).toBeNull();
  });
});

describe("formatação", () => {
  it("minutos", () => {
    expect(formatMinutes(45)).toBe("45min");
    expect(formatMinutes(120)).toBe("2h");
    expect(formatMinutes(85)).toBe("1h 25min");
  });
  it("relógio", () => {
    expect(formatClock(1500)).toBe("25:00");
    expect(formatClock(59)).toBe("00:59");
  });
});

describe("navegação", () => {
  it("tem as 7 abas", () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual([
      "Início",
      "Tutor de Voz",
      "Materiais",
      "Provas",
      "Estágio",
      "Carreira",
      "Progresso",
    ]);
  });
  it("marca a aba ativa", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/", "/provas")).toBe(false);
    expect(isActive("/provas", "/provas/flashcards")).toBe(true);
  });
});

describe("datas no fuso do Brasil", () => {
  it("23h em Brasília (02h UTC) ainda é o mesmo dia", () => {
    expect(localDateString(new Date("2026-12-03T02:00:00Z"))).toBe("2026-12-02");
  });
  it("soma dias atravessando o mês", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("conta dias até a prova", () => {
    expect(diffDays("2026-12-02", "2026-12-08")).toBe(6);
  });
  it("segunda-feira da semana", () => {
    expect(startOfWeek("2026-12-02")).toBe("2026-11-30"); // quarta → segunda
    expect(startOfWeek("2026-12-06")).toBe("2026-11-30"); // domingo → segunda anterior
  });
});

describe("computeStreak (sequência)", () => {
  const today = "2026-12-02";
  it("conta dias seguidos até hoje", () => {
    expect(computeStreak(["2026-11-30", "2026-12-01", "2026-12-02"], today)).toBe(3);
  });
  it("não quebra se hoje ainda não estudou", () => {
    expect(computeStreak(["2026-11-30", "2026-12-01"], today)).toBe(2);
  });
  it("quebra se pulou um dia", () => {
    expect(computeStreak(["2026-11-29", "2026-11-30"], today)).toBe(0);
  });
  it("sem estudos, zero", () => {
    expect(computeStreak([], today)).toBe(0);
  });
});

describe("weekMinutes / minutesOn", () => {
  const sessions = [
    { study_date: "2026-11-30", minutes: 25 },
    { study_date: "2026-11-30", minutes: 30 },
    { study_date: "2026-12-02", minutes: 15 },
    { study_date: "2026-11-20", minutes: 99 },
  ];
  it("soma por dia da semana atual", () => {
    const w = weekMinutes(sessions, "2026-12-02");
    expect(w.map((d) => d.minutes)).toEqual([55, 0, 15, 0, 0, 0, 0]);
    expect(w[2].isToday).toBe(true);
    expect(w[3].isFuture).toBe(true);
  });
  it("total do dia", () => {
    expect(minutesOn(sessions, "2026-11-30")).toBe(55);
  });
});
