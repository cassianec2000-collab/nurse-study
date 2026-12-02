/**
 * LIMITE DIÁRIO POR ESTUDANTE (para o app continuar grátis)
 */
import "server-only";
import { AI } from "./config";
import { localDateString } from "../study";
import type { createClient } from "../supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Registra o uso. Devolve false se a estudante já atingiu o limite de hoje. */
export async function consumeAi(supabase: Supabase, kind: "message" | "audio", audioSeconds = 0): Promise<boolean> {
  const { data, error } = await supabase.rpc("use_ai", {
    p_day: localDateString(),
    p_messages: kind === "message" ? 1 : 0,
    p_audio_seconds: Math.max(0, Math.min(120, Math.round(audioSeconds))),
    p_message_limit: AI.dailyMessages,
    p_audio_limit: AI.dailyAudioSeconds,
  });
  if (error) throw new Error("Não consegui conferir seu limite de uso.");
  return typeof data === "number" && data > 0;
}

export const LIMIT_MESSAGE = "Você chegou ao limite de conversas de hoje. Amanhã tem mais! Enquanto isso, que tal revisar seus flashcards? 💜";
