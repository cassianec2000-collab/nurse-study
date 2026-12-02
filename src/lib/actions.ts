"use server";
/**
 * AÇÕES QUE GRAVAM DADOS (rodam sempre no servidor).
 * Cada ação confere quem está logada antes de salvar.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import { localDateString } from "./study";
import { friendlyDbError } from "./db-errors";
import { buildStudyPlan } from "./planner";
import { review, type Grade } from "./srs";

export type ActionState = { ok: boolean; message: string } | null;

const DEMO_MSG: ActionState = {
  ok: false,
  message: "Modo demonstração: assim que o Supabase estiver conectado, isto será salvo na sua conta.",
};

/** Abre o Supabase já conferindo o login. Devolve null se não houver ninguém logado. */
async function authed() {
  const supabase = await createClient();
  // getClaims confere a assinatura do login no próprio servidor do app (mais rápido que getUser)
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  return { supabase, user: { id } };
}

function text(form: FormData, key: string, max: number): string {
  return String(form.get(key) ?? "")
    .trim()
    .slice(0, max);
}

/* ---------- Tempo de estudo ---------- */
const KINDS = ["manual", "pomodoro", "tutor", "questoes", "flashcards"] as const;

export async function logStudy(minutes: number, kind: (typeof KINDS)[number] = "manual"): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600 || !KINDS.includes(kind)) {
    return { ok: false, message: "Tempo inválido." };
  }
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta para salvar." };
  const { error } = await a.supabase
    .from("study_sessions")
    .insert({ user_id: a.user.id, minutes, kind, study_date: localDateString() });
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui salvar o tempo.") };
  revalidatePath("/", "layout");
  return { ok: true, message: `+${minutes} min registrados. Mandou bem! 💜` };
}

/* ---------- Provas ---------- */
export async function addExam(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const title = text(form, "title", 120);
  const discipline = text(form, "discipline", 60);
  const examDate = text(form, "exam_date", 10);
  if (!title || !discipline || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
    return { ok: false, message: "Preencha o nome, a disciplina e a data da prova." };
  }
  if (examDate < localDateString()) return { ok: false, message: "A data da prova já passou." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta para salvar." };
  const { data: exam, error } = await a.supabase
    .from("exams")
    .insert({ user_id: a.user.id, title, discipline, exam_date: examDate })
    .select("id")
    .single();
  if (error || !exam) return { ok: false, message: friendlyDbError(error?.message, "Não consegui salvar a prova.") };

  // Cronograma automático: usa os temas dos seus materiais desta disciplina
  const { data: mats } = await a.supabase.from("materials").select("topic, title").eq("discipline", discipline).limit(30);
  const topics = (mats ?? []).map((m) => m.topic || m.title);
  const plan = buildStudyPlan({ today: localDateString(), examDate, discipline, topics });
  let planError: string | null = null;
  if (plan.length) {
    const r = await a.supabase.from("exam_tasks").insert(plan.map((t) => ({ ...t, user_id: a.user.id, exam_id: exam.id })));
    planError = r.error?.message ?? null;
  }

  revalidatePath("/", "layout");
  if (planError) return { ok: true, message: `Prova salva, mas não consegui montar o cronograma: ${friendlyDbError(planError, "")}` };
  return { ok: true, message: `Prova salva! Montei um cronograma com ${plan.length} tarefas até o dia da prova. 📅` };
}

export async function deleteExam(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  await a.supabase.from("exams").delete().eq("id", id);
  revalidatePath("/", "layout");
  return { ok: true, message: "Prova removida." };
}

/* ---------- Diário de estágio ---------- */
export async function addDiaryEntry(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const content = text(form, "content", 5000);
  const sector = text(form, "sector", 60);
  if (content.length < 3) return { ok: false, message: "Escreva um pouquinho sobre o seu dia antes de salvar." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta para salvar." };
  const { error } = await a.supabase
    .from("diary_entries")
    .insert({ user_id: a.user.id, content, sector, entry_date: localDateString() });
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui salvar o registro.") };
  revalidatePath("/estagio");
  return { ok: true, message: "Registro salvo no seu diário. 📓" };
}

/* ---------- Perfil ---------- */
export async function updateProfile(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const fullName = text(form, "full_name", 80);
  const semester = Number(form.get("semester")) || null;
  const goal = Number(form.get("daily_goal_minutes"));
  if (!fullName) return { ok: false, message: "Diga como você quer ser chamada." };
  if (semester !== null && (semester < 1 || semester > 10)) return { ok: false, message: "Semestre entre 1 e 10." };
  if (!Number.isInteger(goal) || goal < 5 || goal > 600) return { ok: false, message: "Meta entre 5 e 600 minutos." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase
    .from("profiles")
    // "upsert" = atualiza o perfil, ou cria se ainda não existir
    .upsert({ id: a.user.id, full_name: fullName, semester, daily_goal_minutes: goal });
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui salvar o perfil.") };
  revalidatePath("/", "layout");
  return { ok: true, message: "Perfil atualizado!" };
}

/* ---------- Sair e apagar conta ---------- */
export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/entrar");
}

export async function deleteMyAccount(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  if (text(form, "confirm", 20).toUpperCase() !== "APAGAR") {
    return { ok: false, message: "Para confirmar, digite APAGAR no campo." };
  }
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  // Primeiro apaga os arquivos enviados (o banco não apaga arquivos sozinho)
  const { data: files } = await a.supabase.from("materials").select("storage_path");
  const paths = (files ?? []).map((f) => f.storage_path);
  for (let i = 0; i < paths.length; i += 100) await a.supabase.storage.from("materiais").remove(paths.slice(i, i + 100));
  const { error } = await a.supabase.rpc("delete_my_account");
  if (error) return { ok: false, message: "Não consegui apagar agora. Tente de novo ou fale com a administradora." };
  await a.supabase.auth.signOut();
  redirect("/entrar?conta=apagada");
}

/* ---------- Materiais ---------- */
export async function updateMaterial(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const id = text(form, "id", 36);
  const title = text(form, "title", 120);
  const discipline = text(form, "discipline", 60);
  const topic = text(form, "topic", 80);
  if (!title || !discipline) return { ok: false, message: "Preencha o título e a disciplina." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase.from("materials").update({ title, discipline, topic }).eq("id", id);
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui salvar.") };
  revalidatePath("/materiais", "layout");
  return { ok: true, message: "Material atualizado!" };
}

export async function deleteMaterial(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { data } = await a.supabase.from("materials").select("storage_path").eq("id", id).maybeSingle();
  if (!data) return { ok: false, message: "Material não encontrado." };
  await a.supabase.storage.from("materiais").remove([data.storage_path]);
  await a.supabase.from("materials").delete().eq("id", id);
  revalidatePath("/materiais", "layout");
  redirect("/materiais");
}

/** Depois de um envio feito pelo navegador, atualiza as telas */
export async function refreshMaterials() {
  revalidatePath("/materiais", "layout");
  revalidatePath("/");
}

/* ---------- Tutor ---------- */
export async function resolveMistake(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  await a.supabase.from("tutor_mistakes").update({ resolved: true }).eq("id", id);
  revalidatePath("/tutor");
  return { ok: true, message: "Marcado como aprendido! 🎉" };
}

/* ---------- Cronograma ---------- */
export async function toggleTask(id: string, done: boolean): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase.from("exam_tasks").update({ done }).eq("id", id);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/", "layout");
  return { ok: true, message: done ? "Tarefa concluída! 💪" : "Tarefa reaberta." };
}

/* ---------- Questões ---------- */
const Q_KINDS = ["multipla", "discursiva", "caso", "calculo"];
export async function saveAttempt(input: { discipline: string; kind: string; question: unknown; answer: string; correct: boolean }): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  if (!Q_KINDS.includes(input.kind)) return { ok: false, message: "Tipo inválido." };
  const question = JSON.stringify(input.question ?? {});
  if (question.length > 12000) return { ok: false, message: "Questão grande demais." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase.from("question_attempts").insert({
    user_id: a.user.id,
    discipline: String(input.discipline ?? "").slice(0, 60),
    kind: input.kind,
    question: JSON.parse(question),
    answer: String(input.answer ?? "").slice(0, 4000),
    correct: Boolean(input.correct),
  });
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui registrar a resposta.") };
  revalidatePath("/progresso");
  return { ok: true, message: input.correct ? "Acerto registrado!" : "Guardei no seu banco de erros." };
}

export async function markReviewed(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  await a.supabase.from("question_attempts").update({ reviewed: true }).eq("id", id);
  revalidatePath("/provas/erros");
  return { ok: true, message: "Tirado do banco de erros. 🎉" };
}

/* ---------- Flashcards ---------- */
export async function addFlashcards(cards: { frente: string; verso: string }[], discipline: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const rows = (Array.isArray(cards) ? cards : [])
    .slice(0, 30)
    .map((c) => ({ front: String(c.frente ?? "").trim().slice(0, 500), back: String(c.verso ?? "").trim().slice(0, 1000) }))
    .filter((c) => c.front && c.back);
  if (!rows.length) return { ok: false, message: "Nenhum cartão para salvar." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase
    .from("flashcards")
    .insert(rows.map((r) => ({ ...r, user_id: a.user.id, discipline: String(discipline ?? "").slice(0, 60), due_date: localDateString() })));
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui salvar os cartões.") };
  revalidatePath("/", "layout");
  return { ok: true, message: `${rows.length} cartões adicionados à sua revisão de hoje!` };
}

export async function createFlashcard(_prev: ActionState, form: FormData): Promise<ActionState> {
  const r = await addFlashcards([{ frente: text(form, "front", 500), verso: text(form, "back", 1000) }], text(form, "discipline", 60));
  return r?.ok ? { ok: true, message: "Cartão criado!" } : r;
}

export async function reviewFlashcard(id: string, grade: Grade): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  if (!["errei", "dificil", "facil"].includes(grade)) return { ok: false, message: "Inválido." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { data: card } = await a.supabase.from("flashcards").select("ease, interval_days, repetitions").eq("id", id).maybeSingle();
  if (!card) return { ok: false, message: "Cartão não encontrado." };
  await a.supabase.from("flashcards").update(review(card, grade, localDateString())).eq("id", id);
  return { ok: true, message: "" };
}

export async function deleteFlashcard(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  await a.supabase.from("flashcards").delete().eq("id", id);
  revalidatePath("/provas/flashcards");
  return { ok: true, message: "Cartão apagado." };
}

/* ---------- Resumos e mapas ---------- */
export async function saveNote(input: { materialId: string | null; kind: "resumo" | "mapa"; title: string; content: unknown }): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const content = JSON.stringify(input.content ?? {});
  if (content.length > 30000 || !["resumo", "mapa"].includes(input.kind)) return { ok: false, message: "Conteúdo inválido." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase.from("study_notes").insert({
    user_id: a.user.id,
    material_id: input.materialId && /^[0-9a-f-]{36}$/i.test(input.materialId) ? input.materialId : null,
    kind: input.kind,
    title: String(input.title ?? "Resumo").slice(0, 160) || "Resumo",
    content: JSON.parse(content),
  });
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui salvar.") };
  revalidatePath("/provas/resumos");
  return { ok: true, message: "Salvo na sua lista de resumos!" };
}

export async function deleteNote(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  await a.supabase.from("study_notes").delete().eq("id", id);
  revalidatePath("/provas/resumos");
  return { ok: true, message: "Apagado." };
}

/* ---------- Carreira e bem-estar ---------- */
export async function saveCareerGoal(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const horizon = Number(form.get("horizon"));
  const progress = Math.max(0, Math.min(100, Math.round(Number(form.get("progress")) || 0)));
  if (![1, 5, 10].includes(horizon)) return { ok: false, message: "Meta inválida." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase
    .from("career_goals")
    .upsert({ user_id: a.user.id, horizon, goal: text(form, "goal", 300), progress, updated_at: new Date().toISOString() });
  if (error) return { ok: false, message: friendlyDbError(error.message, "Não consegui salvar a meta.") };
  revalidatePath("/carreira");
  return { ok: true, message: "Meta salva! ✨" };
}

export async function wellbeingCheckin(mood: number): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  if (![1, 2, 3, 4].includes(mood)) return { ok: false, message: "Inválido." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase.from("wellbeing_checkins").insert({ user_id: a.user.id, mood });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  return { ok: true, message: "Obrigada por compartilhar. 💜" };
}

/** Refaz o cronograma de uma prova (para provas criadas antes do cronograma existir) */
export async function rebuildPlan(examId: string): Promise<ActionState> {
  if (!isSupabaseConfigured()) return DEMO_MSG;
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { data: exam } = await a.supabase.from("exams").select("id, discipline, exam_date").eq("id", examId).maybeSingle();
  if (!exam) return { ok: false, message: "Prova não encontrada." };
  const { data: mats } = await a.supabase.from("materials").select("topic, title").eq("discipline", exam.discipline).limit(30);
  const plan = buildStudyPlan({
    today: localDateString(),
    examDate: exam.exam_date,
    discipline: exam.discipline,
    topics: (mats ?? []).map((m) => m.topic || m.title),
  });
  await a.supabase.from("exam_tasks").delete().eq("exam_id", exam.id);
  if (plan.length) await a.supabase.from("exam_tasks").insert(plan.map((t) => ({ ...t, user_id: a.user.id, exam_id: exam.id })));
  revalidatePath("/", "layout");
  return { ok: true, message: "Cronograma atualizado com seus materiais!" };
}
