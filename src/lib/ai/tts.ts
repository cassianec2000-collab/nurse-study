/**
 * VOZ NATURAL (texto → fala) pelo Google Cloud Text-to-Speech.
 * Vozes "Chirp 3 HD" soam como uma pessoa de verdade.
 * Configuração (na Vercel):
 *   TTS_API_KEY       → chave de API do Google Cloud (secreta)
 *   TTS_VOICE         → nome da voz (padrão: pt-BR-Chirp3-HD-Aoede, feminina)
 *   TTS_DAILY_CHARS   → caracteres por estudante por dia (padrão 6000, ~25 respostas)
 * Sem a chave, o app usa a voz do próprio celular.
 */
import "server-only";

export const TTS = {
  apiKey: process.env.TTS_API_KEY ?? "",
  voice: process.env.TTS_VOICE ?? "pt-BR-Chirp3-HD-Aoede",
  fallbackVoice: "pt-BR-Neural2-A",
  dailyChars: Number(process.env.TTS_DAILY_CHARS ?? 6000),
};

export function isTtsConfigured(): boolean {
  return TTS.apiKey.length > 10;
}

async function synthesizeWith(text: string, voice: string): Promise<Response> {
  return fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(TTS.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: "pt-BR", name: voice },
      audioConfig: { audioEncoding: "MP3", speakingRate: 1.0 },
    }),
    signal: AbortSignal.timeout(20_000),
  });
}

/** Devolve o áudio MP3 da fala. Se a voz escolhida não existir, tenta uma voz reserva. */
export async function synthesize(text: string): Promise<Uint8Array> {
  let res = await synthesizeWith(text, TTS.voice);
  if (res.status === 400 && TTS.voice !== TTS.fallbackVoice) res = await synthesizeWith(text, TTS.fallbackVoice);
  if (!res.ok) throw new Error(`tts ${res.status}`);
  const data = (await res.json()) as { audioContent?: string };
  if (!data.audioContent) throw new Error("tts vazio");
  return Uint8Array.from(Buffer.from(data.audioContent, "base64"));
}
