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

export type ActionState = { ok: boolean; message: string } | null;

const DEMO_MSG: ActionState = {
  ok: false,
  message: "Modo demonstração: assim que o Supabase estiver conectado, isto será salvo na sua conta.",
};

/** Abre o Supabase já conferindo o login. Devolve null se não houver ninguém logado. */
async function authed() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { supabase, user: data.user };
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
  if (error) return { ok: false, message: "Não consegui salvar agora. Tente de novo." };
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
  const { error } = await a.supabase.from("exams").insert({ user_id: a.user.id, title, discipline, exam_date: examDate });
  if (error) return { ok: false, message: "Não consegui salvar a prova. Tente de novo." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Prova salva! Vou te lembrar da contagem regressiva." };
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
  if (error) return { ok: false, message: "Não consegui salvar o registro. Tente de novo." };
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
  if (semester !== null && (semester < 1 || semester > 12)) return { ok: false, message: "Semestre entre 1 e 12." };
  if (!Number.isInteger(goal) || goal < 5 || goal > 600) return { ok: false, message: "Meta entre 5 e 600 minutos." };
  const a = await authed();
  if (!a) return { ok: false, message: "Entre na sua conta." };
  const { error } = await a.supabase
    .from("profiles")
    // "upsert" = atualiza o perfil, ou cria se ainda não existir
    .upsert({ id: a.user.id, full_name: fullName, semester, daily_goal_minutes: goal });
  if (error) return { ok: false, message: "Não consegui salvar. Tente de novo." };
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
  if (error) return { ok: false, message: "Não consegui salvar. Tente de novo." };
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
