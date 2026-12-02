/**
 * Decide quais lembretes cada amiga deve receber agora (roda no servidor a cada 15 min).
 * Usa o fuso horário salvo no perfil, para o lembrete chegar na hora certa dela.
 */
import { fmtDose } from "./tratamento";
import type { Profile } from "./types";

export type Lembrete = { kind: "dose1" | "dose2" | "foto"; ref: string; title: string; body: string; url: string };

/** Data (AAAA-MM-DD), dia da semana e minutos do dia no fuso da pessoa */
export function zoned(now: Date, tz: string): { date: string; weekday: number; minutes: number } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  } catch {
    return zoned(now, "America/Sao_Paulo");
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { date: `${get("year")}-${get("month")}-${get("day")}`, weekday, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function dueReminders(
  p: Pick<Profile, "injection_weekday" | "injection_time" | "current_dose" | "second_reminder_hours" | "photo_reminder_weeks" | "timezone" | "start_date" | "nickname">,
  lastInjectionAt: string | null,
  lastPhotoOn: string | null,
  now = new Date(),
): Lembrete[] {
  const out: Lembrete[] = [];
  const local = zoned(now, p.timezone || "America/Sao_Paulo");
  const [hh, mm] = p.injection_time.split(":").map(Number);
  const daysSince = (local.weekday - p.injection_weekday + 7) % 7;
  const schedDate = addDays(local.date, -daysSince);
  const elapsed = daysSince * 1440 + local.minutes - ((hh || 0) * 60 + (mm || 0)); // minutos depois do horário marcado
  const started = !p.start_date || p.start_date <= schedDate;
  const lastLocal = lastInjectionAt ? zoned(new Date(lastInjectionAt), p.timezone).date : null;
  const done = lastLocal != null && lastLocal >= addDays(schedDate, -3);
  const name = (p.nickname || "").trim().split(/\s+/)[0];

  if (started && !done && elapsed >= 0) {
    const second = Math.max(1, p.second_reminder_hours || 3) * 60;
    if (elapsed < 12 * 60 && elapsed < second) {
      out.push({ kind: "dose1", ref: schedDate, title: name ? `Oi, ${name}! 💜` : "Oi, linda! 💜", body: `Hoje é dia da sua picadinha de ${fmtDose(p.current_dose)} 💉💜`, url: "/picadinha" });
    } else if (elapsed >= second && elapsed < second + 12 * 60) {
      out.push({ kind: "dose2", ref: schedDate, title: "Ei, não esquece! 💉", body: "Ei, não esquece da sua picadinha! Quando tomar, é só registrar aqui 💜", url: "/picadinha" });
    }
  }

  const weeks = p.photo_reminder_weeks;
  if (weeks > 0 && local.minutes >= 600 && local.minutes < 1260) {
    const since = lastPhotoOn ? dayDiff(lastPhotoOn, local.date) : null;
    if (since == null || since >= weeks * 7) {
      const period = since == null ? local.date.slice(0, 7) : `${lastPhotoOn}:${Math.floor(since / (weeks * 7))}`;
      out.push({ kind: "foto", ref: period, title: "Hora da fotinho de progresso 📸", body: "Que tal registrar como você está hoje? Ninguém além de você vê 💚", url: "/fotos" });
    }
  }
  return out;
}
