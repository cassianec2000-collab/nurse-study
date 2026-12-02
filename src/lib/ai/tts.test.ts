import { afterEach, describe, expect, it, vi } from "vitest";

process.env.TTS_API_KEY = "chave-tts-de-teste";
const { synthesize, isTtsConfigured } = await import("./tts");

afterEach(() => vi.unstubAllGlobals());
const ok = (b64: string) => new Response(JSON.stringify({ audioContent: b64 }), { status: 200 });

describe("voz natural", () => {
  it("está configurada com a chave", () => {
    expect(isTtsConfigured()).toBe(true);
  });
  it("pede a voz feminina em pt-BR e devolve o áudio", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok(Buffer.from("mp3").toString("base64")));
    vi.stubGlobal("fetch", fetchMock);
    const audio = await synthesize("Oi, Ana!");
    expect(Buffer.from(audio).toString()).toBe("mp3");
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.voice).toEqual({ languageCode: "pt-BR", name: "pt-BR-Chirp3-HD-Aoede" });
  });
  it("usa a voz reserva se a principal não existir", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 400 }))
      .mockResolvedValueOnce(ok(Buffer.from("x").toString("base64")));
    vi.stubGlobal("fetch", fetchMock);
    await synthesize("Oi");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).voice.name).toBe("pt-BR-Neural2-A");
  });
});
