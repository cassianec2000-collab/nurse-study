import { describe, expect, it } from "vitest";
import { parseBlocks } from "./rich-text";

describe("formatação das respostas", () => {
  it("separa parágrafos e listas", () => {
    const b = parseBlocks("Intro\n\n- um\n- dois\n1. primeiro\n2. segundo\nFim");
    expect(b.map((x) => x.type)).toEqual(["p", "ul", "ol", "p"]);
    expect(b[1]).toEqual({ type: "ul", items: ["um", "dois"] });
  });
});
