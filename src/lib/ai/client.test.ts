import { afterEach, describe, expect, it, vi } from "vitest";

process.env.AI_API_KEY = "chave-de-teste-123";
const { chatCompletion, transcribe, AiError } = await import("./client");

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
    expect(init.headers.Authorization).toBe("Bearer chave-de-teste-123");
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

  it("explica com gentileza quando a IA está ocupada", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(429, {})));
    await expect(chatCompletion("r", [])).rejects.toThrow(/ocupada/);
    await expect(chatCompletion("r", [])).rejects.toBeInstanceOf(AiError);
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
