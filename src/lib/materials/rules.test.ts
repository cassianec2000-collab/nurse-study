import { describe, expect, it } from "vitest";
import {
  cleanText,
  detectKind,
  formatBytes,
  officeXmlToText,
  safeStorageName,
  sortSlidePaths,
  suggestDiscipline,
  titleFromFileName,
  unsupportedMessage,
} from "./rules";

describe("detectKind", () => {
  it("reconhece os formatos aceitos", () => {
    expect(detectKind("Aula 3.PDF")).toBe("pdf");
    expect(detectKind("foto.jpeg")).toBe("foto");
    expect(detectKind("camera", "image/jpeg")).toBe("foto");
    expect(detectKind("slides.pptx")).toBe("slides");
    expect(detectKind("resumo.docx")).toBe("documento");
    expect(detectKind("notas.txt")).toBe("texto");
  });
  it("recusa formatos não suportados com mensagem útil", () => {
    expect(detectKind("velho.ppt")).toBeNull();
    expect(unsupportedMessage("velho.ppt")).toMatch(/pptx/);
    expect(unsupportedMessage("IMG_1.HEIC")).toMatch(/HEIC/);
  });
});

describe("nomes", () => {
  it("título a partir do arquivo", () => {
    expect(titleFromFileName("aula_3-antibioticos.pdf")).toBe("aula 3 antibioticos");
  });
  it("nome seguro para guardar", () => {
    expect(safeStorageName("Aula 3 – Antibióticos (final).PDF")).toBe("aula-3-antibioticos-final.pdf");
    expect(safeStorageName("....")).toMatch(/^arquivo\./);
  });
});

describe("cleanText", () => {
  it("junta palavras hifenizadas e tira espaços extras", () => {
    expect(cleanText("medica-\nmento   de   uso\n\n\n\noral")).toBe("medicamento de uso\n\noral");
  });
});

describe("officeXmlToText", () => {
  it("lê slides (PPTX)", () => {
    const xml = '<p:sld><a:p><a:r><a:t>Choque</a:t></a:r><a:r><a:t> hipovolêmico</a:t></a:r></a:p><a:p><a:r><a:t>PA &lt; 90 &amp; FC &gt; 100</a:t></a:r></a:p></p:sld>';
    expect(officeXmlToText(xml, "a")).toBe("Choque hipovolêmico\nPA < 90 & FC > 100");
  });
  it("lê Word (DOCX)", () => {
    const xml = '<w:body><w:p><w:r><w:t xml:space="preserve">Sinais </w:t></w:r><w:r><w:t>vitais</w:t></w:r></w:p></w:body>';
    expect(officeXmlToText(xml, "w")).toBe("Sinais vitais");
  });
  it("ordena slides numericamente", () => {
    expect(sortSlidePaths(["ppt/slides/slide10.xml", "ppt/slides/slide2.xml", "ppt/slides/_rels/slide1.xml.rels", "ppt/slides/slide1.xml"])).toEqual([
      "ppt/slides/slide1.xml",
      "ppt/slides/slide2.xml",
      "ppt/slides/slide10.xml",
    ]);
  });
});

describe("suggestDiscipline", () => {
  it("sugere pela frequência de palavras-chave", () => {
    expect(suggestDiscipline("Antibiótico: dose, posologia e efeito adverso do fármaco.")).toBe("Farmacologia");
    expect(suggestDiscipline("Consulta de pré-natal: a gestante deve fazer o pré-natal...")).toBe("Saúde da Mulher");
  });
  it("não chuta quando não há pistas", () => {
    expect(suggestDiscipline("Lista de compras: pão, leite")).toBeNull();
  });
});

describe("formatBytes", () => {
  it("formata tamanhos", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(12.4 * 1024 * 1024)).toBe("12,4 MB");
  });
});
