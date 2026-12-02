import { describe, expect, it } from "vitest";
import {
  bulaNextStep,
  currentWeek,
  doseStatus,
  doseTimeline,
  isUnregisteredBrand,
  journeyLabel,
  suggestSite,
  timelineText,
  totalWeeks,
} from "./tratamento";
import { parsePlateAnalysis, seloFromNota } from "./prato";
import { classificarGlicemia } from "./saude";
import type { Injection } from "./types";

const inj = (taken_at: string, dose_mg = 2.5, site: Injection["site"] = "barriga-esq"): Injection => ({
  id: taken_at,
  user_id: "u",
  taken_at,
  dose_mg,
  site,
  notes: null,
});

describe("jornada", () => {
  it("converte meses em semanas (13 meses = 56 semanas)", () => {
    expect(totalWeeks(12)).toBe(52);
    expect(totalWeeks(13)).toBe(56);
    expect(totalWeeks(18)).toBe(78);
    expect(totalWeeks(24)).toBe(104);
    expect(totalWeeks(null)).toBeNull();
  });
  it("conta a semana atual a partir do início", () => {
    expect(currentWeek("2026-01-05", new Date(2026, 0, 5))).toBe(1);
    expect(currentWeek("2026-01-05", new Date(2026, 0, 11))).toBe(1);
    expect(currentWeek("2026-01-05", new Date(2026, 0, 12))).toBe(2);
    expect(currentWeek("2026-01-05", new Date(2026, 4, 18))).toBe(20);
    expect(currentWeek("2026-02-01", new Date(2026, 0, 12))).toBeNull();
  });
  it("monta a frase da tela inicial", () => {
    expect(journeyLabel({ start_date: "2026-01-05", duration_months: 13 }, new Date(2026, 4, 18))).toBe("Semana 20 de 56 da sua jornada");
    expect(journeyLabel({ start_date: "2026-01-05", duration_months: null }, new Date(2026, 4, 18))).toBe("Semana 20 da sua jornada");
  });
});

describe("picadinha da semana", () => {
  // segunda-feira às 20h
  const p = { injection_weekday: 1, injection_time: "20:00", current_dose: 5, start_date: "2026-01-05" };

  it("avisa no dia marcado", () => {
    const s = doseStatus(p, [inj("2026-11-23T23:00:00.000Z")], new Date(2026, 10, 30, 9)); // segunda 30/11
    expect(s.kind).toBe("hoje");
  });
  it("considera feita quando já registrou nesta semana", () => {
    const s = doseStatus(p, [inj(new Date(2026, 10, 30, 20, 5).toISOString())], new Date(2026, 11, 2, 9));
    expect(s.kind).toBe("feita");
    if (s.kind === "feita") expect(s.next.getDate()).toBe(7);
  });
  it("esquecida com 4 dias ou mais até a próxima: aplicar assim que lembrar", () => {
    // não aplicou na segunda 30/11; hoje é quarta 02/12 às 9h → faltam ~5 dias
    const s = doseStatus(p, [inj(new Date(2026, 10, 23, 20).toISOString())], new Date(2026, 11, 2, 9));
    expect(s.kind).toBe("esquecida");
    if (s.kind === "esquecida") expect(s.aplicarAgora).toBe(true);
  });
  it("esquecida com menos de 4 dias até a próxima: pular", () => {
    // sexta 04/12 às 21h → faltam ~2,9 dias
    const s = doseStatus(p, [inj(new Date(2026, 10, 23, 20).toISOString())], new Date(2026, 11, 4, 21));
    expect(s.kind).toBe("esquecida");
    if (s.kind === "esquecida") expect(s.aplicarAgora).toBe(false);
  });
  it("antes da primeira picadinha mostra a contagem", () => {
    const s = doseStatus({ ...p, start_date: "2026-12-07" }, [], new Date(2026, 11, 2, 9));
    expect(s.kind).toBe("antes");
    if (s.kind === "antes") expect(s.next.getDate()).toBe(7);
  });
});

describe("doses e locais", () => {
  it("monta a linha do tempo das doses", () => {
    const list = [
      ...[0, 1, 2, 3].map((w) => inj(new Date(2026, 0, 5 + w * 7).toISOString(), 2.5)),
      ...[4, 5, 6].map((w) => inj(new Date(2026, 0, 5 + w * 7).toISOString(), 5)),
    ];
    expect(timelineText(doseTimeline(list))).toBe("2,5 mg por 4 semanas → 5 mg por 3 semanas (atual)");
  });
  it("segue a bula: +2,5 mg depois de 4 semanas, até 15 mg", () => {
    expect(bulaNextStep(2.5, 4)).toEqual({ proxima: 5, semanasFaltando: 0 });
    expect(bulaNextStep(5, 2)).toEqual({ proxima: 7.5, semanasFaltando: 2 });
    expect(bulaNextStep(15, 10).proxima).toBeNull();
  });
  it("sugere o local usado há mais tempo", () => {
    expect(suggestSite([])).toBe("barriga-esq");
    expect(suggestSite([inj("2026-01-01", 2.5, "barriga-esq")])).toBe("barriga-dir");
  });
});

describe("medicamento", () => {
  it("reconhece marcas sem registro", () => {
    expect(isUnregisteredBrand("Lipoless")).toBe(true);
    expect(isUnregisteredBrand("lipo less")).toBe(true);
    expect(isUnregisteredBrand("TG 5mg")).toBe(true);
    expect(isUnregisteredBrand("t36")).toBe(true);
    expect(isUnregisteredBrand("Tirzédral")).toBe(true);
    expect(isUnregisteredBrand("Mounjaro")).toBe(false);
    expect(isUnregisteredBrand("Zepbound")).toBe(false);
    expect(isUnregisteredBrand("tgo")).toBe(false);
  });
});

describe("prato e glicemia", () => {
  it("lê a resposta da IA com segurança", () => {
    const a = parsePlateAnalysis('```json\n{"itens":"arroz, feijão e frango","proteina_g":"32 g","calorias":520,"nota":8.5,"dicas":["ótimo"]}\n```');
    expect(a.proteina_g).toBe(32);
    expect(a.selo).toBe("campeao");
    expect(a.dicas).toEqual(["ótimo"]);
  });
  it("define o selo pela nota", () => {
    expect(seloFromNota(9)).toBe("campeao");
    expect(seloFromNota(6)).toBe("bom");
    expect(seloFromNota(3)).toBe("ajustar");
  });
  it("classifica a glicemia", () => {
    expect(classificarGlicemia(65, "jejum")).toBe("baixa");
    expect(classificarGlicemia(110, "jejum")).toBe("alvo");
    expect(classificarGlicemia(150, "jejum")).toBe("acima");
    expect(classificarGlicemia(150, "depois")).toBe("alvo");
    expect(classificarGlicemia(300, "depois")).toBe("alta");
  });
});

import { compareSummary } from "./tratamento";
describe("comparação", () => {
  it("monta a frase do antes e depois", () => {
    expect(compareSummary({ days: 112, weightBefore: 90, weightAfter: 81.5, waistBefore: 100, waistAfter: 88 })).toBe("−8,5 kg e −12 cm de cintura em 16 semanas 💚");
    expect(compareSummary({ days: 14, weightBefore: 80, weightAfter: 80.5, waistBefore: null, waistAfter: null })).toBe("2 semanas de jornada e muito cuidado com você 💜");
  });
});
