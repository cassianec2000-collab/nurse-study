import "server-only";
/**
 * CAMADA DE DADOS
 * Toda leitura do banco passa por aqui. Cada função descobre quem está logada
 * e só busca os dados DELA (e o banco ainda confere isso com as regras RLS).
 *
 * Sem Supabase configurado, devolve dados de exemplo (modo demonstração).
 */
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import { SAMPLE_USER, WEEK_HOURS } from "./sample-data";
import { addDays, computeStreak, diffDays, localDateString, minutesOn, weekMinutes } from "./study";

export type Viewer = {
  id: string;
  name: string;
  firstName: string;
  email: string;
  semester: number | null;
  dailyGoalMinutes: number;
  demo: boolean;
};

export type StudySession = { study_date: string; minutes: number };
export type Exam = { id: string; title: string; discipline: string; exam_date: string; inDays: number };
export type DiaryEntry = { id: string; entry_date: string; sector: string; content: string };

const DEMO_VIEWER: Viewer = {
  id: "demo",
  name: "Ana Souza",
  firstName: SAMPLE_USER.name,
  email: "ana@exemplo.com",
  semester: SAMPLE_USER.semester,
  dailyGoalMinutes: SAMPLE_USER.goalMinutes,
  demo: true,
};

/** Quem está usando o app agora. Manda para /entrar se ninguém estiver logado. */
export const getViewer = cache(async (): Promise<Viewer> => {
  if (!isSupabaseConfigured()) return DEMO_VIEWER;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/entrar");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, semester, daily_goal_minutes")
    .eq("id", auth.user.id)
    .maybeSingle();

  const name = profile?.full_name || auth.user.email?.split("@")[0] || "Estudante";
  return {
    id: auth.user.id,
    name,
    firstName: name.split(" ")[0],
    email: auth.user.email ?? "",
    semester: profile?.semester ?? null,
    dailyGoalMinutes: profile?.daily_goal_minutes ?? 60,
    demo: false,
  };
});

/** Resumo do tempo de estudo: hoje, sequência e semana */
export const getStudyOverview = cache(async () => {
  const viewer = await getViewer();
  const today = localDateString();
  let sessions: StudySession[];

  if (viewer.demo) {
    // Monta uma semana de exemplo a partir dos dados fictícios
    const monday = addDays(today, -((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7));
    sessions = WEEK_HOURS.map((d, i) => ({ study_date: addDays(monday, i), minutes: d.minutes })).filter(
      (s) => s.study_date <= today,
    );
    for (let i = 7; i < SAMPLE_USER.streakDays + 7; i++) sessions.push({ study_date: addDays(today, -i), minutes: 30 });
    sessions = sessions.filter((s) => s.study_date !== today);
    sessions.push({ study_date: today, minutes: SAMPLE_USER.todayMinutes });
  } else {
    const supabase = await createClient();
    const { data } = await supabase
      .from("study_sessions")
      .select("study_date, minutes")
      .gte("study_date", addDays(today, -90))
      .order("study_date", { ascending: false });
    sessions = data ?? [];
  }

  const week = weekMinutes(sessions, today);
  return {
    today,
    todayMinutes: minutesOn(sessions, today),
    streak: computeStreak(
      sessions.map((s) => s.study_date),
      today,
    ),
    week,
    weekTotal: week.reduce((sum, d) => sum + d.minutes, 0),
    studiedDates: new Set(sessions.map((s) => s.study_date)),
  };
});

/** Provas de hoje em diante, da mais próxima para a mais distante */
export const getUpcomingExams = cache(async (): Promise<Exam[]> => {
  const viewer = await getViewer();
  const today = localDateString();
  if (viewer.demo) {
    return [
      { id: "demo", title: "P2 – Antimicrobianos e analgésicos", discipline: "Farmacologia", exam_date: addDays(today, 6), inDays: 6 },
    ];
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("exams")
    .select("id, title, discipline, exam_date")
    .gte("exam_date", today)
    .order("exam_date", { ascending: true })
    .limit(10);
  return (data ?? []).map((e) => ({ ...e, inDays: diffDays(today, e.exam_date) }));
});

/** Últimos registros do diário de estágio */
export const getDiaryEntries = cache(async (): Promise<DiaryEntry[]> => {
  const viewer = await getViewer();
  if (viewer.demo) {
    return [
      {
        id: "demo",
        entry_date: addDays(localDateString(), -1),
        sector: "Clínica Médica",
        content: "Aferi sinais vitais de 4 pacientes e acompanhei uma punção venosa. Preciso treinar a técnica de fixação.",
      },
    ];
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("diary_entries")
    .select("id, entry_date, sector, content")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(10);
  return data ?? [];
});
