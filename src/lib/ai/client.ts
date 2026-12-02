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
  if (status === 429) {
    return /day|daily|per_day|PerDay/i.test(detail)
      ? "A cota gratuita de IA de hoje acabou. Ela renova amanhã. 💜"
      : `A IA gratuita está no limite de uso agora. Espere 1 minutinho e tente de novo.${extra}`;
  }
  if (status === 503) return "A IA do Google está congestionada agora. Espere 1 minutinho e tente de novo.";
  if (status === 504) return "A IA demorou demais para responder. Tente de novo (de preferência com uma pergunta mais curta).";
  if (status === 401 || status === 403) return `A chave da IA não foi aceita. Confira AI_API_KEY na Vercel.${extra}`;
  if (status === 404 || status === 400) return `O modelo de IA configurado não está disponível.${extra}`;
  return `A IA não respondeu agora. Tente de novo em instantes.${extra}`;
}

/** Último modelo que respondeu bem (o app tenta ele primeiro da próxima vez) */
let lastGoodModel: string | null = null;
/** O modelo recusou o ajuste "reasoning_effort"? Então não mandamos mais (economiza uma tentativa) */
let skipReasoning = false;
/** Para o diagnóstico mostrar qual modelo respondeu */
export function lastModelUsed() {
  return lastGoodModel;
}

/** Modelos cuja cota gratuita acabou: ficam de fora até a hora marcada */
const exhaustedUntil = new Map<string, number>();
function markExhausted(model: string, daily: boolean) {
  // cota do dia: tenta de novo em 3 horas; cota por minuto: em 1 minuto
  exhaustedUntil.set(model, Date.now() + (daily ? 3 * 3_600_000 : 60_000));
}

const TOTAL_BUDGET_MS = 45_000; // a Vercel corta em 60 s: paramos antes para dar uma mensagem clara
const MAX_MODELS = 4; // no máximo 4 modelos por pergunta

export async function chatCompletion(
  system: string,
  history: ChatTurn[],
  opts: { maxTokens?: number; temperature?: number } = {},
): Promise<string> {
  const isGemini = AI.provider === "gemini";
  const deadline = Date.now() + TOTAL_BUDGET_MS;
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
      // Cada tentativa espera no máximo 25 s (ou o que sobrar do tempo total)
      signal: AbortSignal.timeout(Math.max(3000, Math.min(25_000, deadline - Date.now()))),
    }).catch((e: Error) => new Response(JSON.stringify({ error: { message: e.name === "TimeoutError" ? "demorou demais" : e.message } }), { status: 504 }));

  let lastStatus = 500;
  let lastDetail = "";
  const base = isGemini && !process.env.AI_MODEL ? await geminiModels() : AI.models;
  const available = (m: string) => (exhaustedUntil.get(m) ?? 0) < Date.now();
  const models = [...new Set([lastGoodModel, ...base].filter((m): m is string => Boolean(m)))].filter(available).slice(0, MAX_MODELS);
  if (!models.length) throw new AiError("A cota gratuita de IA acabou por agora. Tente de novo mais tarde. 💜", 429);

  for (const model of models) {
    if (Date.now() > deadline - 3000) break; // sem tempo para outra tentativa
    const body: Record<string, unknown> = {
      model,
      temperature: opts.temperature ?? 0.6,
      // O Gemini "pensa" antes de responder; damos mais espaço para não cortar a resposta
      max_tokens: (opts.maxTokens ?? 400) * (isGemini ? 4 : 1),
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, ...history],
    };
    if (isGemini && !skipReasoning) body.reasoning_effort = "none"; // respostas rápidas

    let res = await call(body);
    // Se o modelo recusar algum ajuste opcional, tenta de novo sem ele
    if (res.status === 400 && "reasoning_effort" in body) {
      delete body.reasoning_effort;
      res = await call(body);
      if (res.ok) skipReasoning = true;
    }
    if (res.status === 400 && "response_format" in body) {
      delete body.response_format;
      res = await call(body);
    }
    if (res.ok) {
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content ?? "";
      if (text.trim()) {
        lastGoodModel = model;
        return text;
      }
      lastStatus = 502;
      lastDetail = "resposta vazia";
      continue;
    }
    lastStatus = res.status;
    lastDetail = await errorDetail(res);
    if (model === lastGoodModel) lastGoodModel = null;
    // 429 = cota deste modelo acabou: cada modelo do Gemini tem a sua cota, então tentamos o próximo
    if (res.status === 429) {
      markExhausted(model, /day|daily|per_day|PerDay/i.test(lastDetail));
      continue;
    }
    if (res.status === 401 || res.status === 403) break;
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
  // Ordem: Flash atual → Flash-Lite (cota gratuita maior) → outros Flash e Lite descobertos.
  // Cada modelo tem a sua própria cota diária: alternar entre eles rende mais perguntas grátis.
  const flash = discovered.filter((m) => !m.includes("lite"));
  const lite = discovered.filter((m) => m.includes("lite"));
  const list = [
    ...new Set(["gemini-flash-latest", "gemini-flash-lite-latest", flash[0], lite[0], ...AI.models, flash[1], lite[1]].filter((m): m is string => Boolean(m))),
  ];
  cachedModels = { list, at: Date.now() };
  return list;
}
