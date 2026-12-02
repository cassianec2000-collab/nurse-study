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
import { ACCURACY, MATERIALS, SAMPLE_FLASHCARDS, SAMPLE_USER, WEAK_POINTS, WEEK_HOURS } from "./sample-data";
import { addDays, computeStreak, diffDays, localDateString, minutesOn, weekMinutes } from "./study";

export type Viewer = {
  id: string;
  name: string;
  firstName: string;
  email: string;
  semester: number | null;
  dailyGoalMinutes: number;
  demo: boolean;
  /** true quando ainda não escolheu o nome/semestre (mostra as boas-vindas) */
  needsOnboarding: boolean;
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
  needsOnboarding: false,
};

/** Quem está usando o app agora. Manda para /entrar se ninguém estiver logado. */
export const getViewer = cache(async (): Promise<Viewer> => {
  if (!isSupabaseConfigured()) return DEMO_VIEWER;

  const supabase = await createClient();
  // getClaims confere o login sem uma ida extra ao servidor de autenticação (mais rápido)
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims?.sub) redirect("/entrar");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, semester, daily_goal_minutes")
    .eq("id", claims.sub)
    .maybeSingle();

  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const metaName = String(meta.full_name ?? meta.name ?? "").trim();
  const name = profile?.full_name || metaName || "Estudante";
  return {
    id: claims.sub,
    name,
    firstName: name.split(" ")[0],
    email: String(claims.email ?? ""),
    semester: profile?.semester ?? null,
    dailyGoalMinutes: profile?.daily_goal_minutes ?? 60,
    demo: false,
    needsOnboarding: !profile?.full_name || !profile?.semester,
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

/* ============================ MATERIAIS ============================ */

export type MaterialRow = {
  id: string;
  title: string;
  kind: "pdf" | "foto" | "slides" | "documento" | "texto";
  discipline: string;
  topic: string;
  size_bytes: number;
  page_count: number;
  ocr_pages: number;
  text_chars: number;
  created_at: string;
};
export type MaterialFull = MaterialRow & { text_content: string; storage_path: string };

const MATERIAL_COLUMNS = "id, title, kind, discipline, topic, size_bytes, page_count, ocr_pages, text_chars, created_at";

function demoMaterials(): MaterialFull[] {
  const kindMap = { pdf: "pdf", foto: "foto", slides: "slides", texto: "texto" } as const;
  return MATERIALS.map((m, i) => ({
    id: `demo-${m.id}`,
    title: m.title,
    kind: kindMap[m.kind],
    discipline: m.discipline,
    topic: m.topic,
    size_bytes: (i + 1) * 900_000,
    page_count: m.pages,
    ocr_pages: m.kind === "foto" ? m.pages : 0,
    text_chars: m.status === "erro" ? 0 : 12_000,
    created_at: new Date(Date.now() - i * 86_400_000).toISOString(),
    storage_path: "",
    text_content:
      m.status === "erro"
        ? ""
        : "[Página 1]\nEste é um texto de exemplo. Quando o login estiver ligado, aqui aparece o texto lido do seu arquivo, que o tutor vai usar para conversar com você sobre ele.",
  }));
}

/** Lista os materiais, com filtro por disciplina e busca por palavras */
export const listMaterials = cache(async (opts: { discipline?: string; q?: string } = {}): Promise<MaterialRow[]> => {
  const viewer = await getViewer();
  if (viewer.demo) {
    const q = opts.q?.toLowerCase();
    return demoMaterials().filter(
      (m) => (!opts.discipline || m.discipline === opts.discipline) && (!q || (m.title + m.topic).toLowerCase().includes(q)),
    );
  }
  const supabase = await createClient();
  let query = supabase.from("materials").select(MATERIAL_COLUMNS).order("created_at", { ascending: false }).limit(200);
  if (opts.discipline) query = query.eq("discipline", opts.discipline);
  if (opts.q) query = query.textSearch("search", opts.q, { type: "websearch", config: "portuguese" });
  const { data } = await query;
  return (data ?? []) as MaterialRow[];
});

/** Quantos materiais por disciplina e quanto espaço já foi usado */
export const getMaterialStats = cache(async () => {
  const viewer = await getViewer();
  let rows: { discipline: string; size_bytes: number }[];
  if (viewer.demo) rows = demoMaterials();
  else {
    const supabase = await createClient();
    const { data } = await supabase.from("materials").select("discipline, size_bytes");
    rows = data ?? [];
  }
  const byDiscipline: Record<string, number> = {};
  for (const r of rows) byDiscipline[r.discipline] = (byDiscipline[r.discipline] ?? 0) + 1;
  return { byDiscipline, usedBytes: rows.reduce((s, r) => s + r.size_bytes, 0), total: rows.length };
});

/** Um material completo (com o texto lido) */
export const getMaterial = cache(async (id: string): Promise<MaterialFull | null> => {
  const viewer = await getViewer();
  if (viewer.demo) return demoMaterials().find((m) => m.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("materials")
    .select(MATERIAL_COLUMNS + ", text_content, storage_path")
    .eq("id", id)
    .maybeSingle();
  return (data as MaterialFull | null) ?? null;
});

/* ============================ TUTOR ============================ */

export type Mistake = { id: string; topic: string };

/** Materiais com texto (para escolher o que o tutor usa) e erros para retomar */
export const getTutorData = cache(async () => {
  const viewer = await getViewer();
  if (viewer.demo) {
    return {
      materials: demoMaterials()
        .filter((m) => m.text_chars > 0)
        .map((m) => ({ id: m.id, title: m.title, discipline: m.discipline })),
      mistakes: [
        { id: "d1", topic: "Gentamicina: nefro e ototoxicidade" },
        { id: "d2", topic: "Glasgow: resposta motora" },
        { id: "d3", topic: "Gotejamento: fórmula de macrogotas" },
      ] as Mistake[],
    };
  }
  const supabase = await createClient();
  const [materials, mistakes] = await Promise.all([
    supabase.from("materials").select("id, title, discipline").gt("text_chars", 0).order("created_at", { ascending: false }).limit(100),
    supabase.from("tutor_mistakes").select("id, topic").eq("resolved", false).order("created_at", { ascending: false }).limit(8),
  ]);
  return { materials: materials.data ?? [], mistakes: (mistakes.data ?? []) as Mistake[] };
});

/* ============================ ETAPA 5 ============================ */

export type ExamTask = { id: string; exam_id: string; task_date: string; title: string; minutes: number; done: boolean };

/** Tarefas do cronograma: de hoje em diante (e atrasadas não feitas dos últimos 3 dias) */
export const getPlanTasks = cache(async (): Promise<ExamTask[]> => {
  const viewer = await getViewer();
  const today = localDateString();
  if (viewer.demo) {
    const { buildStudyPlan } = await import("./planner");
    return buildStudyPlan({ today, examDate: addDays(today, 6), discipline: "Farmacologia", topics: ["Antimicrobianos", "Analgésicos"] }).map((t, i) => ({
      ...t,
      id: `demo-${i}`,
      exam_id: "demo",
      done: i === 0,
    }));
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("exam_tasks")
    .select("id, exam_id, task_date, title, minutes, done")
    .gte("task_date", addDays(today, -3))
    .order("task_date")
    .order("position")
    .limit(200);
  return (data ?? []).filter((t) => t.task_date >= today || !t.done);
});

export type FlashcardRow = { id: string; front: string; back: string; discipline: string; ease: number; interval_days: number; repetitions: number };

export const getFlashcardStats = cache(async () => {
  const viewer = await getViewer();
  if (viewer.demo) {
    const due = SAMPLE_FLASHCARDS.map((c, i) => ({ id: `demo-${i}`, front: c.front, back: c.back, discipline: "Fundamentos", ease: 2.5, interval_days: 0, repetitions: 0 }));
    return { due, total: 42 };
  }
  const supabase = await createClient();
  const today = localDateString();
  const [due, total] = await Promise.all([
    supabase.from("flashcards").select("id, front, back, discipline, ease, interval_days, repetitions").lte("due_date", today).order("due_date").limit(100),
    supabase.from("flashcards").select("id", { count: "exact", head: true }),
  ]);
  return { due: (due.data ?? []) as FlashcardRow[], total: total.count ?? 0 };
});

export type Attempt = { id: string; discipline: string; kind: string; question: Record<string, unknown>; answer: string; correct: boolean; created_at: string };

/** Banco de erros: respostas erradas ainda não revisadas */
export const getWrongAttempts = cache(async (): Promise<Attempt[]> => {
  const viewer = await getViewer();
  if (viewer.demo) {
    return [
      {
        id: "demo-e1",
        discipline: "Farmacologia",
        kind: "multipla",
        question: { enunciado: "Qual efeito adverso exige monitorar a função renal no uso de gentamicina?", alternativas: ["Hepatotoxicidade", "Nefrotoxicidade", "Hiperglicemia", "Fotossensibilidade"], correta: 1, explicacao: "Aminoglicosídeos são nefrotóxicos e ototóxicos." },
        answer: "Hepatotoxicidade",
        correct: false,
        created_at: new Date().toISOString(),
      },
    ];
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("question_attempts")
    .select("id, discipline, kind, question, answer, correct, created_at")
    .eq("correct", false)
    .eq("reviewed", false)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as Attempt[];
});

export type Note = { id: string; kind: "resumo" | "mapa"; title: string; content: unknown; created_at: string };

export const getNotes = cache(async (): Promise<Note[]> => {
  const viewer = await getViewer();
  if (viewer.demo) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("study_notes").select("id, kind, title, content, created_at").order("created_at", { ascending: false }).limit(50);
  return (data ?? []) as Note[];
});

export type CareerGoal = { horizon: 1 | 5 | 10; goal: string; progress: number };

export const getCareerGoals = cache(async (): Promise<CareerGoal[]> => {
  const viewer = await getViewer();
  const defaults: CareerGoal[] = [
    { horizon: 1, goal: "", progress: 0 },
    { horizon: 5, goal: "", progress: 0 },
    { horizon: 10, goal: "", progress: 0 },
  ];
  if (viewer.demo) {
    return [
      { horizon: 1, goal: "Formar com boas notas e passar no estágio da UTI", progress: 55 },
      { horizon: 5, goal: "Residência em Terapia Intensiva concluída", progress: 10 },
      { horizon: 10, goal: "Coordenar uma equipe de enfermagem e dar aulas", progress: 3 },
    ];
  }
  const supabase = await createClient();
  const { data } = await supabase.from("career_goals").select("horizon, goal, progress");
  return defaults.map((d) => (data ?? []).find((g) => g.horizon === d.horizon) ?? d) as CareerGoal[];
});

/** Números para a aba Progresso: acerto por disciplina, pontos fracos e conquistas */
export const getProgressStats = cache(async () => {
  const viewer = await getViewer();
  const [overview, flash] = await Promise.all([getStudyOverview(), getFlashcardStats()]);
  let attempts: { discipline: string; correct: boolean; question: Record<string, unknown> }[] = [];
  let mistakes: { topic: string; discipline: string }[] = [];
  let tutorSessions = 0;
  let materialsCount = 0;
  if (viewer.demo) {
    attempts = ACCURACY.flatMap((a) =>
      Array.from({ length: 20 }, (_, i) => ({ discipline: a.discipline, correct: i < Math.round(a.pct / 5), question: {} })),
    );
    mistakes = WEAK_POINTS.map((w) => ({ topic: w.topic, discipline: w.discipline }));
    tutorSessions = 12;
    materialsCount = 5;
  } else {
    const supabase = await createClient();
    const since = addDays(localDateString(), -30);
    const [a, m, t, mat] = await Promise.all([
      supabase.from("question_attempts").select("discipline, correct, question").gte("created_at", since).limit(2000),
      supabase.from("tutor_mistakes").select("topic, discipline").eq("resolved", false).order("created_at", { ascending: false }).limit(6),
      supabase.from("study_sessions").select("id", { count: "exact", head: true }).eq("kind", "tutor"),
      supabase.from("materials").select("id", { count: "exact", head: true }),
    ]);
    attempts = (a.data ?? []) as typeof attempts;
    mistakes = m.data ?? [];
    tutorSessions = t.count ?? 0;
    materialsCount = mat.count ?? 0;
  }

  const byDiscipline = new Map<string, { total: number; right: number }>();
  for (const at of attempts) {
    const key = at.discipline || "Geral";
    const cur = byDiscipline.get(key) ?? { total: 0, right: 0 };
    cur.total++;
    if (at.correct) cur.right++;
    byDiscipline.set(key, cur);
  }
  const accuracy = [...byDiscipline.entries()]
    .map(([discipline, v]) => ({ discipline, pct: Math.round((v.right / v.total) * 100), total: v.total }))
    .sort((x, y) => y.pct - x.pct);
  const totalAttempts = attempts.length;
  const overall = totalAttempts ? Math.round((attempts.filter((a) => a.correct).length / totalAttempts) * 100) : null;

  const achievements = [
    { title: "Primeiro passo", desc: "Estudar pela primeira vez", unlocked: overview.studiedDates.size > 0 },
    { title: "Primeira semana", desc: "7 dias seguidos", unlocked: overview.streak >= 7 },
    { title: "Maratonista", desc: "30 dias seguidos", unlocked: overview.streak >= 30 },
    { title: "Voz confiante", desc: "5 conversas com o tutor", unlocked: tutorSessions >= 5 },
    { title: "Biblioteca", desc: "5 materiais enviados", unlocked: materialsCount >= 5 },
    { title: "Questionadora", desc: "50 questões respondidas", unlocked: totalAttempts >= 50 },
    { title: "Memória de elefante", desc: "30 flashcards criados", unlocked: flash.total >= 30 },
    { title: "Meta batida", desc: "Cumprir a meta do dia", unlocked: overview.todayMinutes >= viewer.dailyGoalMinutes },
  ];

  return { accuracy, overall, totalAttempts, mistakes, achievements, tutorSessions };
});
