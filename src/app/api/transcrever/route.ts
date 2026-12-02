/**
 * POST /api/transcrever — transforma o áudio gravado em texto (Whisper).
 * Recebe um formulário com "audio" (arquivo) e "seconds" (duração).
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAiConfigured, serverSpeechToText } from "@/lib/ai/config";
import { AiError, transcribe } from "@/lib/ai/client";
import { consumeAi } from "@/lib/ai/usage";

const MAX_BYTES = 4 * 1024 * 1024; // limite seguro da Vercel

// Tempo máximo de resposta (segundos) na Vercel
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured() || !isAiConfigured()) {
    return NextResponse.json({ text: "Por que a gentamicina precisa de atenção com os rins?", demo: true });
  }
  if (!serverSpeechToText()) {
    return NextResponse.json({ error: "Nesta configuração, a voz é reconhecida pelo navegador. Atualize a página." }, { status: 400 });
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const seconds = Number(form?.get("seconds") ?? 0);
  if (!(audio instanceof Blob) || audio.size === 0) return NextResponse.json({ error: "Não recebi o áudio." }, { status: 400 });
  if (audio.size > MAX_BYTES || seconds > 120) return NextResponse.json({ error: "Áudio muito longo. Fale em partes de até 1 minuto." }, { status: 413 });

  try {
    if (!(await consumeAi(supabase, "audio", seconds))) {
      return NextResponse.json({ error: "Seu tempo de voz de hoje acabou. Você ainda pode responder por texto. 💜", limit: true }, { status: 429 });
    }
    const type = audio.type || "audio/webm";
    const ext = type.includes("mp4") || type.includes("m4a") || type.includes("aac") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
    const text = await transcribe(audio, `fala.${ext}`);
    if (!text) return NextResponse.json({ error: "Não consegui entender. Tente falar mais perto do microfone." }, { status: 422 });
    return NextResponse.json({ text });
  } catch (e) {
    const message = e instanceof AiError ? e.message : "Não consegui transformar sua fala em texto agora.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
