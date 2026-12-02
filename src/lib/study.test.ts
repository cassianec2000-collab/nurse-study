import { describe, expect, it } from "vitest";
import { daysUntil, doseVolume, dripRate, formatClock, formatMinutes, goalPercent, greeting } from "./study";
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
