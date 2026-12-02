/**
 * CONFIGURAÇÃO DA IA (lida só no servidor; as chaves nunca vão para o navegador)
 *
 * O app pode usar VÁRIAS IAs em fila: se a primeira estiver sem cota ou fora do ar,
 * ele usa a próxima, sozinho. Basta colocar as chaves na Vercel:
 *   GEMINI_API_KEY   → Google Gemini (aistudio.google.com)
 *   MISTRAL_API_KEY  → Mistral (console.mistral.ai)
 *   GROQ_API_KEY     → Groq (console.groq.com) — também transforma voz em texto
 *   AI_API_KEY       → chave "principal" de qualquer uma delas (o app reconhece pelo formato)
 * A ordem da fila é: AI_API_KEY → GEMINI → MISTRAL → GROQ.
 * Opcionais: AI_BASE_URL e AI_MODEL (só para a chave principal), AI_STT_MODEL,
 *            AI_DAILY_MESSAGES / AI_DAILY_AUDIO_SECONDS (limites por estudante por dia).
 */
import "server-only";

export type ProviderId = "gemini" | "mistral" | "groq" | "outro";

export type Provider = {
  id: ProviderId;
  name: string;
  apiKey: string;
  baseUrl: string;
  /** Modelos em ordem de preferência */
  models: string[];
  /** Gemini: o app pergunta ao Google quais modelos existem hoje */
  discoverModels: boolean;
};

/** Tira espaços, aspas e quebras de linha coladas sem querer junto com a chave */
export function cleanKey(raw: string | undefined): string {
  return (raw ?? "").trim().replace(/^["'\s]+|["'\s]+$/g, "");
}

/** Descobre o serviço pelo formato da chave */
export function detectProviderId(key: string, baseUrl = ""): ProviderId {
  if (baseUrl.includes("generativelanguage.googleapis.com")) return "gemini";
  if (baseUrl.includes("groq.com")) return "groq";
  if (baseUrl.includes("mistral.ai")) return "mistral";
  if (baseUrl) return "outro";
  if (key.startsWith("gsk_")) return "groq";
  if (key.startsWith("AIza") || key.startsWith("AQ.")) return "gemini";
  if (/^[A-Za-z0-9]{32}$/.test(key)) return "mistral"; // chaves da Mistral: 32 letras e números
  return "gemini";
}

const DEFAULTS: Record<ProviderId, { name: string; baseUrl: string; models: string[] }> = {
  gemini: { name: "Google Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", models: ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"] },
  mistral: { name: "Mistral", baseUrl: "https://api.mistral.ai/v1", models: ["mistral-small-latest", "mistral-medium-latest"] },
  groq: { name: "Groq", baseUrl: "https://api.groq.com/openai/v1", models: ["llama-3.3-70b-versatile"] },
  outro: { name: "serviço de IA", baseUrl: "", models: [] },
};

function makeProvider(id: ProviderId, apiKey: string, baseUrl?: string, model?: string): Provider {
  const d = DEFAULTS[id];
  return {
    id,
    name: d.name,
    apiKey,
    baseUrl: (baseUrl || d.baseUrl).replace(/\/$/, ""),
    models: model ? [model] : [...d.models],
    discoverModels: id === "gemini" && !model,
  };
}

/** Monta a fila de IAs a partir das chaves que existirem */
export function buildProviders(env: Record<string, string | undefined> = process.env): Provider[] {
  const list: Provider[] = [];
  const main = cleanKey(env.AI_API_KEY);
  if (main.length > 10) list.push(makeProvider(detectProviderId(main, env.AI_BASE_URL ?? ""), main, env.AI_BASE_URL, env.AI_MODEL));
  const extra: [ProviderId, string][] = [
    ["gemini", cleanKey(env.GEMINI_API_KEY)],
    ["mistral", cleanKey(env.MISTRAL_API_KEY)],
    ["groq", cleanKey(env.GROQ_API_KEY)],
  ];
  for (const [id, key] of extra) {
    if (key.length > 10 && !list.some((p) => p.apiKey === key)) list.push(makeProvider(id, key));
  }
  return list;
}

export const PROVIDERS = buildProviders();
const primary = PROVIDERS[0];

export const AI = {
  /** Primeira IA da fila (usada nas mensagens de erro e no diagnóstico) */
  provider: (primary?.id ?? "gemini") as ProviderId,
  apiKey: primary?.apiKey ?? "",
  baseUrl: primary?.baseUrl ?? "",
  models: primary?.models ?? [],
  get model() {
    return this.models[0] ?? "";
  },
  sttModel: process.env.AI_STT_MODEL ?? "whisper-large-v3-turbo",
  dailyMessages: Number(process.env.AI_DAILY_MESSAGES ?? 60),
  dailyAudioSeconds: Number(process.env.AI_DAILY_AUDIO_SECONDS ?? 1200),
};

export function isAiConfigured(): boolean {
  return PROVIDERS.length > 0;
}

/** Voz → texto pelo servidor (Whisper) só existe no Groq; sem Groq, o navegador transcreve. */
export function serverSpeechToText(): boolean {
  return PROVIDERS.some((p) => p.id === "groq");
}

/** Nomes das IAs em uso, para a Política de Privacidade e o diagnóstico */
export function aiProviderName(): string {
  const names = [...new Set(PROVIDERS.map((p) => p.name))];
  if (!names.length) return "um serviço de IA";
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}
