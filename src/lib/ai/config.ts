/**
 * CONFIGURAÇÃO DA IA (lida só no servidor; a chave nunca vai para o navegador)
 *
 * A IA é "trocável". O app reconhece o serviço pela chave:
 *   - chave que começa com "gsk_"  → Groq
 *   - qualquer outra (ex.: "AIza…" ou o formato novo "AQ.…") → Google Gemini (Google AI Studio)
 * Variáveis na Vercel:
 *   AI_API_KEY      → chave secreta (obrigatória)
 *   AI_BASE_URL     → endereço do serviço (opcional; definido pela chave)
 *   AI_MODEL        → modelo de conversa (opcional)
 *   AI_STT_MODEL    → modelo de voz → texto (só Groq; com Gemini o navegador faz isso)
 *   AI_DAILY_MESSAGES / AI_DAILY_AUDIO_SECONDS → limites por estudante por dia
 */
import "server-only";

// .trim() e a limpeza tiram espaços, aspas e quebras de linha coladas sem querer junto com a chave
const apiKey = (process.env.AI_API_KEY ?? "").trim().replace(/^["'\s]+|["'\s]+$/g, "");

export type AiProvider = "gemini" | "groq" | "outro";

function detectProvider(): AiProvider {
  const base = process.env.AI_BASE_URL ?? "";
  if (base.includes("generativelanguage.googleapis.com")) return "gemini";
  if (base.includes("groq.com")) return "groq";
  if (base) return "outro";
  // Sem endereço definido: decide pela chave
  return apiKey.startsWith("gsk_") ? "groq" : "gemini";
}

const provider = detectProvider();

const DEFAULTS = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    // "latest" acompanha sempre o modelo Flash mais novo; os outros são reservas
    models: ["gemini-flash-latest", "gemini-2.5-flash", "gemini-2.0-flash"],
  },
  groq: { baseUrl: "https://api.groq.com/openai/v1", models: ["llama-3.3-70b-versatile"] },
  outro: { baseUrl: "", models: [] as string[] },
} as const;

export const AI = {
  provider,
  apiKey,
  baseUrl: (process.env.AI_BASE_URL ?? DEFAULTS[provider].baseUrl).replace(/\/$/, ""),
  /** Modelos em ordem de preferência (se um não existir, tenta o próximo) */
  models: process.env.AI_MODEL ? [process.env.AI_MODEL] : [...DEFAULTS[provider].models],
  get model() {
    return this.models[0] ?? "";
  },
  sttModel: process.env.AI_STT_MODEL ?? "whisper-large-v3-turbo",
  dailyMessages: Number(process.env.AI_DAILY_MESSAGES ?? 60),
  dailyAudioSeconds: Number(process.env.AI_DAILY_AUDIO_SECONDS ?? 1200),
};

export function isAiConfigured(): boolean {
  return AI.apiKey.length > 10;
}

/** Voz → texto pelo servidor (Whisper) só existe no Groq; com outras IAs o navegador transcreve. */
export function serverSpeechToText(): boolean {
  return isAiConfigured() && AI.provider === "groq";
}

/** Nome do serviço de IA, para a Política de Privacidade */
export function aiProviderName(): string {
  return AI.provider === "gemini" ? "Google Gemini" : AI.provider === "groq" ? "Groq" : "um serviço de IA";
}
