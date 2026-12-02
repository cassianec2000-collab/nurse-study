/**
 * POST /api/tutor — uma fala do tutor.
 * Recebe: { mode, history, materialId?, discipline? }
 * Devolve: { text, source, sourceName, mistake }
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAiConfigured } from "@/lib/ai/config";
import { AiError, chatCompletion } from "@/lib/ai/client";
import { chunkText, selectChunks, type Chunk } from "@/lib/ai/context";
import { OPENING_REQUEST, TUTOR_MODE_IDS, buildSystemPrompt, parseTutorReply, sanitizeHistory, type TutorMode } from "@/lib/ai/prompt";
import { LIMIT_MESSAGE, consumeAi } from "@/lib/ai/usage";
import { demoReply } from "@/lib/ai/demo";

// Tempo máximo de resposta (segundos) na Vercel
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const mode: TutorMode = TUTOR_MODE_IDS.includes(body.mode as TutorMode) ? (body.mode as TutorMode) : "livre";
  const history = sanitizeHistory(body.history);
  const materialId = typeof body.materialId === "string" && /^[0-9a-f-]{36}$/i.test(body.materialId) ? body.materialId : null;
  const discipline = typeof body.discipline === "string" ? body.discipline.slice(0, 60) : null;
  const channel: "texto" | "voz" = body.channel === "voz" ? "voz" : "texto";
  const focus = typeof body.focus === "string" ? body.focus.replace(/[<>{}]/g, "").trim().slice(0, 120) || null : null;
  const lastUser = [...history].reverse().find((t) => t.role === "user")?.content ?? "";

  // Modo demonstração (sem Supabase ou sem chave de IA): respostas de exemplo
  if (!isSupabaseConfigured() || !isAiConfigured()) {
    return NextResponse.json({ ...demoReply(mode, history.length === 0, channel), demo: true });
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Entre na sua conta para conversar com o tutor." }, { status: 401 });

  try {
    if (!(await consumeAi(supabase, "message"))) return NextResponse.json({ error: LIMIT_MESSAGE, limit: true }, { status: 429 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }

  // Contexto: material escolhido, ou todos da disciplina (protegido pelas regras RLS)
  let chunks: Chunk[] = [];
  let scopeLabel: string | null = null;
  if (materialId) {
    const { data } = await supabase.from("materials").select("title, text_content").eq("id", materialId).maybeSingle();
    if (data) {
      scopeLabel = data.title;
      chunks = selectChunks(chunkText(data.text_content, data.title), lastUser || data.title);
    }
  } else if (discipline) {
    const { data } = await supabase
      .from("materials")
      .select("title, text_content")
      .eq("discipline", discipline)
      .gt("text_chars", 0)
      .order("created_at", { ascending: false })
      .limit(10);
    if (data?.length) {
      scopeLabel = `${discipline} (todos os materiais)`;
      chunks = selectChunks(
        data.flatMap((m) => chunkText(m.text_content, m.title)),
        lastUser || discipline,
      );
    }
  }

  const [{ data: profile }, { data: mistakes }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", auth.user.id).maybeSingle(),
    supabase.from("tutor_mistakes").select("topic").eq("resolved", false).order("created_at", { ascending: false }).limit(5),
  ]);

  const system = buildSystemPrompt({
    mode,
    studentName: (profile?.full_name || "estudante").split(" ")[0],
    scopeLabel,
    chunks,
    mistakes: mode === "entrevista" ? [] : (mistakes ?? []).map((m) => m.topic),
    focus,
    channel,
  });

  try {
    const raw = await chatCompletion(system, history.length ? history : [{ role: "user", content: OPENING_REQUEST }], {
      maxTokens: channel === "texto" ? 1500 : 400,
    });
    const reply = parseTutorReply(raw, chunks.length > 0, channel);
    const sourceName = reply.source === "material" ? (chunks[0]?.source ?? scopeLabel) : null;

    if (reply.mistake) {
      const already = (mistakes ?? []).some((m) => m.topic.toLowerCase() === reply.mistake!.toLowerCase());
      if (!already) await supabase.from("tutor_mistakes").insert({ user_id: auth.user.id, topic: reply.mistake, discipline: discipline ?? "" });
    }
    return NextResponse.json({ text: reply.text, source: reply.source, sourceName, mistake: reply.mistake });
  } catch (e) {
    const status = e instanceof AiError ? e.status : 500;
    const message = e instanceof AiError ? e.message : "A IA não respondeu agora. Tente de novo em instantes.";
    return NextResponse.json({ error: message }, { status: status === 429 ? 503 : 502 });
  }
}
