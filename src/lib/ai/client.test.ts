import { afterEach, describe, expect, it, vi } from "vitest";

process.env.AI_API_KEY = "gsk_chave-de-teste-123";
const { chatCompletion, transcribe } = await import("./client");

afterEach(() => vi.unstubAllGlobals());

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("chatCompletion", () => {
  it("manda a chave no servidor e lê a resposta", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { choices: [{ message: { content: '{"resposta":"Oi"}' } }] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await chatCompletion("regras", [{ role: "user", content: "oi" }])).toBe('{"resposta":"Oi"}');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer gsk_chave-de-teste-123");
    expect(JSON.parse(init.body).messages[0]).toEqual({ role: "system", content: "regras" });
  });

  it("tenta de novo sem o modo JSON se o modelo recusar", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(400, { error: "json mode not supported" }))
      .mockResolvedValueOnce(reply(200, { choices: [{ message: { content: "texto" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await chatCompletion("r", [])).toBe("texto");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).response_format).toBeUndefined();
  });

  it("cota do dia esgotada: avisa que renova amanhã", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => reply(429, { error: { message: "Quota exceeded for metric: requests per day" } }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(chatCompletion("r", [])).rejects.toThrow(/renova amanhã|acabou por agora/);
  });

  it("explica com gentileza quando a IA está ocupada", async () => {
    vi.resetModules(); // começa sem modelos marcados como "sem cota"
    const fresh = await import("./client");
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => reply(429, {})));
    await expect(fresh.chatCompletion("r", [])).rejects.toThrow(/limite de uso/);
    await expect(fresh.chatCompletion("r", [])).rejects.toBeInstanceOf(fresh.AiError);
  });
});

describe("transcribe", () => {
  it("envia o áudio em português e devolve o texto", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { text: " Doze a vinte. " }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await transcribe(new Blob(["x"], { type: "audio/webm" }), "fala.webm")).toBe("Doze a vinte.");
    const form = fetchMock.mock.calls[0][1].body as FormData;
    expect(form.get("language")).toBe("pt");
    expect(form.get("model")).toBe("whisper-large-v3-turbo");
  });
});

describe("Gemini", () => {
  it("reconhece a chave do Google e tenta o modelo reserva se o primeiro não existir", async () => {
    vi.resetModules();
    process.env.AI_API_KEY = "AIzaChaveDeTeste123456";
    const mod = await import("./client");
    const cfg = await import("./config");
    expect(cfg.AI.provider).toBe("gemini");
    expect(cfg.serverSpeechToText()).toBe(false);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(200, { data: [{ id: "models/gemini-9.9-flash" }] })) // lista de modelos
      .mockResolvedValueOnce(reply(404, {}))
      .mockResolvedValueOnce(reply(200, { choices: [{ message: { content: "ok" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await mod.chatCompletion("r", [])).toBe("ok");
    expect(fetchMock.mock.calls[0][0]).toBe("https://generativelanguage.googleapis.com/v1beta/openai/models");
    expect(fetchMock.mock.calls[1][0]).toBe("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).model).toBe("gemini-flash-latest");
    expect(JSON.parse(fetchMock.mock.calls[2][1].body).model).toBe("gemini-flash-lite-latest");
    process.env.AI_API_KEY = "gsk_chave-de-teste-123";
  });
});

describe("cota por modelo (Gemini)", () => {
  it("quando a cota de um modelo acaba, usa outro modelo", async () => {
    vi.resetModules();
    process.env.AI_API_KEY = "AQ.chave-cota-teste";
    const mod = await import("./client");
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async () => reply(200, { data: [] })) // lista de modelos
      .mockImplementationOnce(async () => reply(429, { error: { message: "Quota exceeded: requests per day" } }))
      .mockImplementationOnce(async () => reply(200, { choices: [{ message: { content: "ok" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await mod.chatCompletion("r", [])).toBe("ok");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).model).toBe("gemini-flash-latest");
    expect(JSON.parse(fetchMock.mock.calls[2][1].body).model).toBe("gemini-flash-lite-latest");
    process.env.AI_API_KEY = "gsk_chave-de-teste-123";
  });
});

describe("escolha automática do modelo do Gemini", () => {
  it("ordena do Flash mais novo para o mais antigo, estáveis antes de preview e lite por último", async () => {
    const { rankGeminiModels } = await import("./client");
    expect(
      rankGeminiModels([
        "models/gemini-2.0-flash",
        "models/gemini-3.8-flash",
        "models/gemini-3.8-flash-preview-09",
        "models/gemini-3.8-flash-lite",
        "models/gemini-3.8-flash-image",
        "models/gemini-2.5-pro",
        "models/text-embedding-004",
      ]),
    ).toEqual(["gemini-3.8-flash", "gemini-3.8-flash-preview-09", "gemini-3.8-flash-lite", "gemini-2.0-flash"]);
  });
});

describe("formato novo de chave do Google", () => {
  it("chave AQ. é reconhecida como Gemini e vai nos dois cabeçalhos", async () => {
    vi.resetModules();
    process.env.AI_API_KEY = "AQ.Ab8_formato_novo-de-teste";
    const cfg = await import("./config");
    expect(cfg.AI.provider).toBe("gemini");
    const mod = await import("./client");
    const fetchMock = vi.fn().mockImplementation(async () => reply(200, { choices: [{ message: { content: "ok" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    await mod.chatCompletion("r", []);
    expect(fetchMock.mock.calls.at(-1)![1].headers["x-goog-api-key"]).toBe("AQ.Ab8_formato_novo-de-teste");
    process.env.AI_API_KEY = "gsk_chave-de-teste-123";
  });
  it("chave gsk_ continua sendo Groq", async () => {
    vi.resetModules();
    process.env.AI_API_KEY = "gsk_chave_do_groq_123";
    expect((await import("./config")).AI.provider).toBe("groq");
    process.env.AI_API_KEY = "gsk_chave-de-teste-123";
  });
});

describe("chave colada com espaços", () => {
  it("limpa espaços, aspas e quebras de linha e reconhece o Gemini", async () => {
    vi.resetModules();
    process.env.AI_API_KEY = '  "AIzaChaveComEspaco123456"\n';
    const cfg = await import("./config");
    expect(cfg.AI.apiKey).toBe("AIzaChaveComEspaco123456");
    expect(cfg.AI.provider).toBe("gemini");
    process.env.AI_API_KEY = "gsk_chave-de-teste-123";
  });
});
