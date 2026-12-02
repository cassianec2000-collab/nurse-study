import { afterEach, describe, expect, it, vi } from "vitest";
import { buildProviders, cleanKey, detectProviderId } from "./config";

// Chave falsa no formato da Mistral (32 letras/números), montada aqui para não parecer uma chave real
const FAKE_MISTRAL = "m".repeat(16) + "0".repeat(16);
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
afterEach(() => vi.unstubAllGlobals());

describe("fila de IAs", () => {
  it("reconhece cada IA pelo formato da chave", () => {
    expect(detectProviderId("AQ.Ab8_xyz")).toBe("gemini");
    expect(detectProviderId("AIzaSyXYZ")).toBe("gemini");
    expect(detectProviderId("gsk_123")).toBe("groq");
    expect(detectProviderId(FAKE_MISTRAL)).toBe("mistral");
    expect(cleanKey('  "abc"\n')).toBe("abc");
  });
  it("monta a fila na ordem: principal, Gemini, Mistral, Groq (sem repetir)", () => {
    const list = buildProviders({
      AI_API_KEY: "AQ.chave-gemini-123",
      GEMINI_API_KEY: "AQ.chave-gemini-123",
      MISTRAL_API_KEY: FAKE_MISTRAL,
      GROQ_API_KEY: "gsk_chave_groq_123",
    });
    expect(list.map((p) => p.id)).toEqual(["gemini", "mistral", "groq"]);
    expect(list[1].baseUrl).toBe("https://api.mistral.ai/v1");
  });
  it("só a Mistral também funciona (sem Gemini)", () => {
    expect(buildProviders({ MISTRAL_API_KEY: FAKE_MISTRAL }).map((p) => p.id)).toEqual(["mistral"]);
  });
});

describe("troca automática de IA", () => {
  it("quando o Gemini está sem cota, responde pela Mistral", async () => {
    vi.resetModules();
    process.env.AI_API_KEY = "";
    process.env.GEMINI_API_KEY = "AQ.gemini-teste-fila";
    process.env.MISTRAL_API_KEY = FAKE_MISTRAL;
    const { chatCompletion, lastModelUsed } = await import("./client");
    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/models")) return reply(200, { data: [] });
      const model = JSON.parse(String(init?.body)).model as string;
      if (model.startsWith("gemini")) return reply(429, { error: { message: "Quota exceeded: requests per day" } });
      return reply(200, { choices: [{ message: { content: "resposta da Mistral" } }] });
    });
    vi.stubGlobal("fetch", fetchMock);
    expect(await chatCompletion("r", [])).toBe("resposta da Mistral");
    expect(lastModelUsed()).toBe("mistral:mistral-small-latest");
    const mistralCall = fetchMock.mock.calls.find((c) => String(c[0]).startsWith("https://api.mistral.ai"));
    expect(mistralCall?.[1].headers.Authorization).toBe(`Bearer ${FAKE_MISTRAL}`);
    delete process.env.GEMINI_API_KEY;
    delete process.env.MISTRAL_API_KEY;
    process.env.AI_API_KEY = "gsk_chave-de-teste-123";
  });
});
