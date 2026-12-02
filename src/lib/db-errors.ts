/**
 * Traduz erros do banco (Supabase) em mensagens que dizem O QUE FAZER.
 */
const TABLE_SCRIPT: Record<string, string> = {
  profiles: "0001",
  study_sessions: "0001",
  exams: "0001",
  diary_entries: "0001",
  materials: "0002",
  ai_usage: "0003",
  tutor_mistakes: "0003",
  exam_tasks: "0005",
  question_attempts: "0005",
  flashcards: "0005",
  study_notes: "0005",
  career_goals: "0005",
  wellbeing_checkins: "0005",
};

export function scriptForTable(table: string): string {
  return TABLE_SCRIPT[table] ?? "0001 a 0005";
}

export function friendlyDbError(message: string | undefined | null, fallback = "Não consegui salvar."): string {
  if (!message) return fallback;
  const table = message.match(/(?:table|relation) ['"]?(?:public\.)?([a-z_]+)['"]?/i)?.[1];
  if (/does not exist|could not find the (table|function)|schema cache/i.test(message)) {
    return `Falta rodar o script ${table ? scriptForTable(table) : "do banco"} no Editor SQL do Supabase. Veja Minha conta → Diagnóstico.`;
  }
  if (/row-level security|permission denied|violates.*policy/i.test(message)) {
    return "O banco recusou por permissão. Rode de novo os scripts no Editor SQL do Supabase (Minha conta → Diagnóstico).";
  }
  if (/jwt|expired|not authenticated|não autenticado/i.test(message)) return "Sua sessão expirou. Saia e entre de novo.";
  if (/fetch failed|network|timeout/i.test(message)) return "Não consegui falar com o banco. Confira a internet ou se o projeto do Supabase está pausado.";
  return `${fallback} (Detalhe técnico: ${message.slice(0, 140)})`;
}
