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
function friendly(status: number, detail = ""): string {
  const extra = detail ? ` (${AI.provider} ${status}: ${detail.slice(0, 160)})` : ` (${AI.provider} ${status})`;
  if (status === 429 || status === 503) return "A IA gratuita está muito ocupada agora. Espere 1 minutinho e tente de novo.";
  if (status === 401 || status === 403) return `A chave da IA não foi aceita. Confira AI_API_KEY na Vercel.${extra}`;
  if (status === 404 || status === 400) return `O modelo de IA configurado não está disponível.${extra}`;
  return `A IA não respondeu agora. Tente de novo em instantes.${extra}`;
}

export async function chatCompletion(
  system: string,
  history: ChatTurn[],
  opts: { maxTokens?: number; temperature?: number } = {},
): Promise<string> {
  const isGemini = AI.provider === "gemini";
  const call = (b: object) =>
    fetch(`${AI.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AI.apiKey}`,
        "Content-Type": "application/json",
        // O Google também aceita a chave neste cabeçalho (vale para todos os formatos de chave)
        ...(isGemini ? { "x-goog-api-key": AI.apiKey } : {}),
      },
      body: JSON.stringify(b),
      signal: AbortSignal.timeout(55_000),
    });

  let lastStatus = 500;
  let lastDetail = "";
  // Tenta cada modelo da lista (se o Google aposentar ou congestionar um, usa o próximo)
  const models = isGemini && !process.env.AI_MODEL ? await geminiModels() : AI.models;
  for (const model of models) {
    const body: Record<string, unknown> = {
      model,
      temperature: opts.temperature ?? 0.6,
      // O Gemini "pensa" antes de responder; damos mais espaço para não cortar a resposta
      max_tokens: (opts.maxTokens ?? 400) * (isGemini ? 4 : 1),
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, ...history],
    };
    if (isGemini) body.reasoning_effort = "none"; // respostas rápidas, sem "pensar" demais

    let res = await call(body);
    // Modelo congestionado (503) ou falha passageira: espera um pouco e tenta de novo uma vez
    if (res.status === 503 || res.status === 500 || res.status === 502) {
      await new Promise((r) => setTimeout(r, 1500));
      res = await call(body);
    }
    // Se o modelo recusar algum ajuste opcional, tenta de novo sem ele
    if (res.status === 400 && "reasoning_effort" in body) {
      delete body.reasoning_effort;
      res = await call(body);
    }
    if (res.status === 400) {
      delete body.response_format;
      res = await call(body);
    }
    if (res.ok) {
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return data.choices?.[0]?.message?.content ?? "";
    }
    lastStatus = res.status;
    lastDetail = await errorDetail(res);
    // Troca para o próximo modelo se este não existir ou estiver congestionado
    if (![400, 404, 500, 502, 503].includes(res.status)) break;
  }
  throw new AiError(friendly(lastStatus, lastDetail), lastStatus);
}

/** Lê a explicação do erro que o serviço de IA devolveu (sem expor a chave) */
async function errorDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as unknown;
    const first = Array.isArray(body) ? body[0] : body;
    const msg = (first as { error?: { message?: string } })?.error?.message ?? "";
    return msg.replace(/AIza[\w-]+|AQ\.[\w.-]+|gsk_[\w-]+/g, "[chave]");
  } catch {
    return "";
  }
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
  if (!res.ok) throw new AiError(friendly(res.status, await errorDetail(res)), res.status);
  const data = (await res.json()) as { text?: string };
  return (data.text ?? "").trim();
}

/* ---------------- Escolha automática do modelo do Gemini ---------------- */

let cachedModels: { list: string[]; at: number } | null = null;

/**
 * Ordena os modelos "Flash" do Gemini do mais novo para o mais antigo.
 * Versões estáveis vêm antes das "preview"; os "lite" ficam por último (reserva).
 */
export function rankGeminiModels(ids: string[]): string[] {
  const version = (id: string) => Number(id.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] ?? 0);
  const usable = ids
    .map((id) => id.replace(/^models\//, ""))
    .filter((id) => /^gemini-[\d.]+-flash/.test(id) && !/image|tts|audio|live|thinking|embedding|exp/.test(id));
  const score = (id: string) => version(id) * 100 - (id.includes("preview") ? 10 : 0) - (id.includes("lite") ? 50 : 0);
  return [...new Set(usable)].sort((a, b) => score(b) - score(a));
}

/** Pergunta ao Google quais modelos existem hoje (guarda a resposta por 1 hora) */
async function geminiModels(): Promise<string[]> {
  if (cachedModels && Date.now() - cachedModels.at < 3_600_000) return cachedModels.list;
  let discovered: string[] = [];
  try {
    const res = await fetch(`${AI.baseUrl}/models`, {
      headers: { Authorization: `Bearer ${AI.apiKey}`, "x-goog-api-key": AI.apiKey },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: { id?: string }[] };
      discovered = rankGeminiModels((data.data ?? []).map((m) => m.id ?? ""));
    }
  } catch {
    // sem a lista, usamos os nomes padrão
  }
  // "flash-latest" primeiro (aponta para o Flash atual), depois os descobertos, depois os padrão
  const list = [...new Set(["gemini-flash-latest", ...discovered.slice(0, 4), ...AI.models, "gemini-flash-lite-latest"])];
  cachedModels = { list, at: Date.now() };
  return list;
}
