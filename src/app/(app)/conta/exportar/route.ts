/**
 * LGPD: baixa um arquivo com TODOS os dados da estudante logada.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { localDateString } from "@/lib/study";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ aviso: "Modo demonstração: não há dados salvos." });
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ erro: "Entre na sua conta." }, { status: 401 });

  const [profile, sessions, exams, diary, materials, tasks, attempts, flashcards, notes, goals, wellbeing, mistakes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle(),
    supabase.from("study_sessions").select("study_date, minutes, kind, created_at").order("study_date"),
    supabase.from("exams").select("title, discipline, exam_date, created_at").order("exam_date"),
    supabase.from("diary_entries").select("entry_date, sector, content, created_at").order("entry_date"),
    supabase.from("materials").select("title, kind, discipline, topic, size_bytes, page_count, created_at, text_content").order("created_at"),
    supabase.from("exam_tasks").select("task_date, title, minutes, done").order("task_date"),
    supabase.from("question_attempts").select("discipline, kind, question, answer, correct, created_at").order("created_at"),
    supabase.from("flashcards").select("discipline, front, back, due_date, created_at").order("created_at"),
    supabase.from("study_notes").select("kind, title, content, created_at").order("created_at"),
    supabase.from("career_goals").select("horizon, goal, progress"),
    supabase.from("wellbeing_checkins").select("mood, created_at").order("created_at"),
    supabase.from("tutor_mistakes").select("topic, discipline, resolved, created_at").order("created_at"),
  ]);

  const body = {
    exportado_em: new Date().toISOString(),
    conta: { email: auth.user.email, criada_em: auth.user.created_at },
    perfil: profile.data,
    tempo_de_estudo: sessions.data ?? [],
    provas: exams.data ?? [],
    diario_de_estagio: diary.data ?? [],
    materiais: materials.data ?? [], // o texto lido de cada arquivo; os arquivos originais podem ser baixados no app
    cronograma: tasks.data ?? [],
    questoes_respondidas: attempts.data ?? [],
    flashcards: flashcards.data ?? [],
    resumos_e_mapas: notes.data ?? [],
    metas_de_carreira: goals.data ?? [],
    bem_estar: wellbeing.data ?? [],
    erros_com_o_tutor: mistakes.data ?? [],
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="nurse-study-meus-dados-${localDateString()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
