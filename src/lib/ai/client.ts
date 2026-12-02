/**
 * CHAMADAS À IA (sempre pelo servidor, a chave nunca aparece no navegador)
 * Usa o formato "compatível com OpenAI", aceito por Groq, Gemini, OpenRouter e outros.
 */
import "server-only";
import { AI } from "./config";
import type { ChatTurn } from "./prompt";

export class AiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Mensagem amigável para cada tipo de erro do serviço de IA */
function friendly(status: number): string {
  if (status === 429) return "A IA gratuita está muito ocupada agora. Espere 1 minutinho e tente de novo.";
  if (status === 401 || status === 403) return "A chave da IA não foi aceita. Avise a administradora do app.";
  if (status === 404 || status === 400) return "O modelo de IA configurado não está disponível. Avise a administradora do app.";
  return "A IA não respondeu agora. Tente de novo em instantes.";
}

export async function chatCompletion(
  system: string,
  history: ChatTurn[],
  opts: { maxTokens?: number; temperature?: number } = {},
): Promise<string> {
  const body = {
    model: AI.model,
    temperature: opts.temperature ?? 0.6,
    max_tokens: opts.maxTokens ?? 400,
    response_format: { type: "json_object" },
    messages: [{ role: "system", content: system }, ...history],
  };
  const call = (b: object) =>
    fetch(`${AI.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${AI.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(b),
      signal: AbortSignal.timeout(55_000),
    });

  let res = await call(body);
  // Alguns modelos não aceitam o "modo JSON": tenta de novo sem ele
  if (res.status === 400) {
    const { response_format: _ignored, ...rest } = body;
    void _ignored;
    res = await call(rest);
  }
  if (!res.ok) throw new AiError(friendly(res.status), res.status);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

/** Voz → texto (Whisper). Recebe o áudio gravado no celular. */
export async function transcribe(audio: Blob, fileName: string): Promise<string> {
  const form = new FormData();
  form.append("file", audio, fileName);
  form.append("model", AI.sttModel);
  form.append("language", "pt");
  form.append("response_format", "json");
  form.append("prompt", "Conversa de estudo de Enfermagem: sinais vitais, SAE, SBAR, farmacologia, COFEN, SUS.");
  const res = await fetch(`${AI.baseUrl}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${AI.apiKey}` },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new AiError(friendly(res.status), res.status);
  const data = (await res.json()) as { text?: string };
  return (data.text ?? "").trim();
}
