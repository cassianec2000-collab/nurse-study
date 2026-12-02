import { describe, expect, it } from "vitest";
import { dueReminders, zoned } from "./lembretes";

const p = {
  injection_weekday: 1, // segunda
  injection_time: "20:00",
  current_dose: 5,
  second_reminder_hours: 3,
  photo_reminder_weeks: 0,
  timezone: "America/Sao_Paulo",
  start_date: "2026-01-05",
  nickname: "Ana Paula",
};
// 30/11/2026 é segunda. São Paulo = UTC-3.
const sp = (iso: string) => new Date(`${iso}-03:00`);

describe("lembretes", () => {
  it("lê a hora no fuso da pessoa", () => {
    expect(zoned(sp("2026-11-30T20:15:00"), "America/Sao_Paulo")).toEqual({ date: "2026-11-30", weekday: 1, minutes: 20 * 60 + 15 });
  });
  it("manda o primeiro lembrete no horário", () => {
    const r = dueReminders(p, "2026-11-23T23:00:00Z", null, sp("2026-11-30T20:05:00"));
    expect(r).toHaveLength(1);
    expect(r[0].kind).toBe("dose1");
    expect(r[0].body).toBe("Hoje é dia da sua picadinha de 5 mg 💉💜");
    expect(r[0].title).toBe("Oi, Ana! 💜");
  });
  it("não manda antes do horário", () => {
    expect(dueReminders(p, null, null, sp("2026-11-30T19:50:00"))).toEqual([]);
  });
  it("manda o segundo lembrete horas depois (mesmo passando da meia-noite)", () => {
    const r = dueReminders(p, "2026-11-23T23:00:00Z", null, sp("2026-11-30T23:10:00"));
    expect(r[0].kind).toBe("dose2");
    expect(dueReminders({ ...p, injection_time: "22:00" }, null, null, sp("2026-12-01T01:30:00"))[0].kind).toBe("dose2");
  });
  it("não lembra quem já registrou", () => {
    expect(dueReminders(p, sp("2026-11-30T20:01:00").toISOString(), null, sp("2026-11-30T23:10:00"))).toEqual([]);
  });
  it("lembra da foto de progresso a cada N semanas, de dia", () => {
    const q = { ...p, photo_reminder_weeks: 2 };
    expect(dueReminders(q, sp("2026-11-30T20:01:00").toISOString(), "2026-11-10", sp("2026-12-02T11:00:00"))[0].kind).toBe("foto");
    expect(dueReminders(q, sp("2026-11-30T20:01:00").toISOString(), "2026-11-25", sp("2026-12-02T11:00:00"))).toEqual([]);
    expect(dueReminders(q, sp("2026-11-30T20:01:00").toISOString(), "2026-11-10", sp("2026-12-02T23:00:00"))).toEqual([]);
  });
});
