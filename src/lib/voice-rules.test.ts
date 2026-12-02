import { describe, expect, it } from "vitest";
import { pickBestVoice, scoreVoice, splitSentences } from "./voice-rules";

describe("escolha da voz", () => {
  const voices = [
    { name: "Samantha", lang: "en-US" },
    { name: "Joana", lang: "pt-PT" },
    { name: "Luciana", lang: "pt-BR" },
    { name: "Microsoft Francisca Online (Natural) - Portuguese (Brazil)", lang: "pt-BR" },
  ];
  it("prefere pt-BR natural", () => {
    expect(pickBestVoice(voices)?.name).toMatch(/Francisca/);
  });
  it("ignora outras línguas", () => {
    expect(scoreVoice({ name: "Samantha", lang: "en-US" })).toBe(-1);
    expect(pickBestVoice([{ name: "Samantha", lang: "en-US" }])).toBeNull();
  });
});

describe("frases", () => {
  it("divide o texto em frases", () => {
    expect(splitSentences("Oi, Ana! Tudo bem? Vamos estudar.")).toEqual(["Oi, Ana!", "Tudo bem?", "Vamos estudar."]);
  });
});
