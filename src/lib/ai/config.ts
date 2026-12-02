/**
 * CONFIGURAÇÃO DA IA (lida só no servidor; a chave nunca vai para o navegador)
 *
 * A IA é "trocável": qualquer serviço compatível com o formato da OpenAI funciona.
 * Padrão: Groq (gratuito). Para trocar, mude estas variáveis na Vercel:
 *   AI_API_KEY      → chave secreta do serviço (obrigatória)
 *   AI_BASE_URL     → endereço do serviço (padrão: Groq)
 *   AI_MODEL        → modelo de conversa
 *   AI_STT_MODEL    → modelo que transforma voz em texto (Whisper)
 *   AI_DAILY_MESSAGES / AI_DAILY_AUDIO_SECONDS → limites por estudante por dia
 */
import "server-only";

export const AI = {
  apiKey: process.env.AI_API_KEY ?? "",
  baseUrl: (process.env.AI_BASE_URL ?? "https://api.groq.com/openai/v1").replace(/\/$/, ""),
  model: process.env.AI_MODEL ?? "llama-3.3-70b-versatile",
  sttModel: process.env.AI_STT_MODEL ?? "whisper-large-v3-turbo",
  dailyMessages: Number(process.env.AI_DAILY_MESSAGES ?? 60),
  dailyAudioSeconds: Number(process.env.AI_DAILY_AUDIO_SECONDS ?? 1200),
};

export function isAiConfigured(): boolean {
  return AI.apiKey.length > 10;
}
