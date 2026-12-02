/**
 * POST /api/falar — transforma a resposta do tutor em áudio com voz natural.
 * Se der qualquer problema, responde 204 e o app usa a voz do celular.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { TTS, isTtsConfigured, synthesize } from "@/lib/ai/tts";
import { localDateString } from "@/lib/study";

// Tempo máximo de resposta (segundos) na Vercel
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured() || !isTtsConfigured()) return new NextResponse(null, { status: 204 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new NextResponse(null, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 1200) : "";
  if (!text) return new NextResponse(null, { status: 204 });

  // Limite diário de voz natural (depois dele, a voz do celular assume)
  const { data: allowed } = await supabase.rpc("use_tts", { p_day: localDateString(), p_chars: text.length, p_limit: TTS.dailyChars });
  if (!allowed) return new NextResponse(null, { status: 204, headers: { "X-Voz": "limite" } });

  try {
    const audio = await synthesize(text);
    return new NextResponse(audio as unknown as BodyInit, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[voz natural]", (e as Error).message);
    return new NextResponse(null, { status: 204 });
  }
}
