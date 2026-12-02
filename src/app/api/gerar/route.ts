/**
 * POST /api/gerar — gera conteúdo de estudo com IA.
 * kind: "questoes" | "corrigir" | "flashcards" | "resumo" | "mapa" | "diario"
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAiConfigured } from "@/lib/ai/config";
import { AiError, chatCompletion } from "@/lib/ai/client";
import { loadContext } from "@/lib/ai/context-db";
import { LIMIT_MESSAGE, consumeAi } from "@/lib/ai/usage";
import { DEMO_GENERATED } from "@/lib/ai/demo";
import {
  GEN_KINDS,
  QUESTION_TYPES,
  diaryPrompt,
  flashcardsPrompt,
  guidePrompt,
  parseGuide,
  gradePrompt,
  mindMapPrompt,
  parseDiarySummary,
  parseFlashcards,
  parseGrade,
  parseMindMap,
  parseQuestions,
  parseSummary,
  questionsPrompt,
  summaryPrompt,
  type GenKind,
  type QuestionType,
} from "@/lib/ai/generate";
import { addDays, diffDays, localDateString } from "@/lib/study";

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Tempo máximo de resposta (segundos) na Vercel
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const kind = body.kind as GenKind;
  if (!GEN_KINDS.includes(kind)) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  const tipo: QuestionType = QUESTION_TYPES.includes(body.tipo as QuestionType) ? (body.tipo as QuestionType) : "multipla";
  const discipline = s(body.discipline, 60) || null;
  const materialId = s(body.materialId, 36) || null;
  const topic = s(body.topic, 120).replace(/[<>{}]/g, "") || null;
  const examId = s(body.examId, 36) || null;

  // Modo demonstração
  if (!isSupabaseConfigured() || !isAiConfigured()) {
    const demo = kind === "questoes" ? DEMO_GENERATED.questoes[tipo] : DEMO_GENERATED[kind];
    return NextResponse.json({ result: demo, demo: true });
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  try {
    if (!(await consumeAi(supabase, "message"))) return NextResponse.json({ error: LIMIT_MESSAGE, limit: true }, { status: 429 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }

  try {
    let prompt: string;
    let parse: (raw: string) => unknown;
    let maxTokens = 1500;

    if (kind === "corrigir") {
      prompt = gradePrompt(s(body.question, 2000), s(body.expected, 2000), s(body.answer, 4000));
      parse = parseGrade;
      maxTokens = 500;
    } else if (kind === "diario") {
      const { data } = await supabase
        .from("diary_entries")
        .select("entry_date, sector, content")
        .gte("entry_date", addDays(localDateString(), -7))
        .order("entry_date");
      if (!data?.length) return NextResponse.json({ error: "Escreva pelo menos um registro no diário nesta semana." }, { status: 400 });
      prompt = diaryPrompt(data);
      parse = parseDiarySummary;
      maxTokens = 700;
    } else if (kind === "roteiro") {
      let examTitle: string | null = null;
      let examDiscipline = discipline;
      let daysLeft: number | null = null;
      if (examId && /^[0-9a-f-]{36}$/i.test(examId)) {
        const { data: exam } = await supabase.from("exams").select("title, discipline, exam_date").eq("id", examId).maybeSingle();
        if (exam) {
          examTitle = exam.title;
          examDiscipline = exam.discipline;
          daysLeft = diffDays(localDateString(), exam.exam_date);
        }
      }
      if (!examTitle && !examDiscipline && !topic) {
        return NextResponse.json({ error: "Escolha uma prova, uma disciplina ou escreva um tema." }, { status: 400 });
      }
      const { data: mats } = examDiscipline
        ? await supabase.from("materials").select("topic, title").eq("discipline", examDiscipline).limit(30)
        : { data: [] as { topic: string; title: string }[] };
      const ctx = await loadContext(supabase, { materialId, discipline: examDiscipline, query: topic ?? examTitle ?? examDiscipline ?? "", maxChars: 5000 });
      prompt = guidePrompt(
        { examTitle, discipline: examDiscipline, daysLeft, topics: [...new Set((mats ?? []).map((m) => m.topic || m.title))], topic },
        ctx.chunks,
        ctx.label,
      );
      parse = parseGuide;
      maxTokens = 2200;
    } else {
      const ctx = await loadContext(supabase, {
        materialId,
        discipline,
        query: topic ?? discipline ?? "",
        maxChars: kind === "resumo" || kind === "mapa" ? 7000 : 5000,
      });
      if ((kind === "resumo" || kind === "mapa") && !ctx.chunks.length && !topic) {
        return NextResponse.json({ error: "Escreva um tema ou escolha um material com texto." }, { status: 400 });
      }
      if (kind === "questoes") {
        prompt = questionsPrompt(tipo, tipo === "discursiva" ? 3 : 5, discipline, ctx.chunks, ctx.label, topic);
        parse = (raw) => parseQuestions(raw, tipo);
        maxTokens = 2200;
      } else if (kind === "flashcards") {
        prompt = flashcardsPrompt(8, discipline, ctx.chunks, ctx.label, topic);
        parse = parseFlashcards;
      } else if (kind === "resumo") {
        prompt = summaryPrompt(ctx.chunks, ctx.label, topic);
        maxTokens = 2000;
        parse = parseSummary;
      } else {
        prompt = mindMapPrompt(ctx.chunks, ctx.label, topic);
        parse = parseMindMap;
      }
    }

    const raw = await chatCompletion(prompt, [{ role: "user", content: "Gere agora, seguindo exatamente o formato." }], { maxTokens, temperature: 0.7 });
    const result = parse(raw);
    if (!result || (Array.isArray(result) && result.length === 0)) {
      return NextResponse.json({ error: "A IA se confundiu desta vez. Toque em gerar de novo." }, { status: 502 });
    }
    return NextResponse.json({ result });
  } catch (e) {
    const message = e instanceof AiError ? e.message : "A IA não respondeu agora. Tente de novo em instantes.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
