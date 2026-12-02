import { describe, expect, it } from "vitest";
import { extractJson, parseGuide, summaryPrompt, parseDiarySummary, parseFlashcards, parseGrade, parseMindMap, parseQuestions, parseSummary, questionsPrompt } from "./generate";

describe("conferidores da IA", () => {
  it("lê questões de múltipla escolha e tira a letra das alternativas", () => {
    const raw = '{"questoes":[{"enunciado":"Valor normal de FR?","alternativas":["A) 8-10","B) 12-20","C) 25-30","D) 30-40"],"correta":1,"explicacao":"12 a 20 irpm."},{"enunciado":"ruim","alternativas":["x"],"correta":5}]}';
    const q = parseQuestions(raw, "multipla");
    expect(q).toHaveLength(1);
    expect(q[0]).toMatchObject({ alternativas: ["8-10", "12-20", "25-30", "30-40"], correta: 1 });
  });
  it("lê discursivas", () => {
    const q = parseQuestions('{"questoes":[{"enunciado":"Explique SBAR","resposta_esperada":"S, B, A, R","explicacao":"..."}]}', "discursiva");
    expect(q[0]).toMatchObject({ tipo: "discursiva", resposta_esperada: "S, B, A, R" });
  });
  it("lixo não quebra", () => {
    expect(parseQuestions("desculpe, não consigo", "multipla")).toEqual([]);
    expect(extractJson("nada")).toBeNull();
    expect(parseSummary("{}")).toBeNull();
  });
  it("nota da discursiva fica entre 0 e 10", () => {
    expect(parseGrade('{"nota":14,"comentario":"Ótimo!"}')).toEqual({ nota: 10, correta: true, comentario: "Ótimo!" });
    expect(parseGrade('{"nota":3,"comentario":"Faltou B."}')?.correta).toBe(false);
  });
  it("flashcards, resumo, mapa e diário", () => {
    expect(parseFlashcards('```json\n{"flashcards":[{"frente":"FC normal?","verso":"60-100 bpm"},{"frente":""}]}\n```')).toEqual([{ frente: "FC normal?", verso: "60-100 bpm" }]);
    expect(parseSummary('{"titulo":"Choque","topicos":[{"titulo":"Tipos","pontos":["hipovolêmico"]}],"pegadinhas":["PA normal não exclui choque"]}')?.topicos).toHaveLength(1);
    expect(parseMindMap('{"centro":"SAE","ramos":[{"titulo":"Etapas","itens":["Histórico"]}]}')?.centro).toBe("SAE");
    expect(parseDiarySummary('{"resumo":"Semana boa","aprendizados":["punção"],"melhorar":[]}')?.aprendizados).toEqual(["punção"]);
  });
  it("instrução de cálculo pede a conta passo a passo e usa o material", () => {
    const p = questionsPrompt("calculo", 5, "Fundamentos", [{ source: "Apostila", text: "gotejamento" }], "Apostila");
    expect(p).toMatch(/passo a passo/);
    expect(p).toMatch(/Apostila/);
  });
});

describe("roteiro e temas", () => {
  it("lê o roteiro da prova e normaliza a prioridade", () => {
    const g = parseGuide('{"titulo":"Roteiro: P2","visao_geral":"Foque em antibióticos.","topicos":[{"titulo":"Aminoglicosídeos","prioridade":"Média","o_que_saber":["nefrotoxicidade"],"perguntas":["Por que monitorar a creatinina?"]},{"titulo":"vazio","o_que_saber":[]}],"dicas":["Faça questões"]}');
    expect(g?.topicos).toHaveLength(1);
    expect(g?.topicos[0].prioridade).toBe("media");
    expect(g?.tipo).toBe("roteiro");
  });
  it("resumo por tema, sem material", () => {
    const p = summaryPrompt([], null, "Insuficiência cardíaca");
    expect(p).toMatch(/TEMA PEDIDO pela estudante: Insuficiência cardíaca/);
    expect(p).toMatch(/conhecimento geral/);
  });
});
