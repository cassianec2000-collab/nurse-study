/**
 * Respostas de exemplo do tutor (quando a IA ainda não está configurada).
 */
import type { TutorMode } from "./prompt";

const OPENINGS: Record<TutorMode, string> = {
  livre: "Oi! Sou a sua tutora de Enfermagem. Pode me perguntar qualquer coisa: explico temas, faço **resumos**, **flashcards**, **questões** e até um **roteiro para a sua prova**. Por onde começamos?",
  simulado: "Oi! Vamos ao simulado oral. Primeira pergunta: quais são os valores normais de frequência respiratória no adulto?",
  explique: "Oi! Me diga qual assunto você quer entender hoje, que eu explico de um jeito simples.",
  relampago: "Revisão relâmpago valendo! O que significa a sigla SAE?",
  caso: "Caso clínico: dona Maria, 72 anos, chega ao pronto-socorro com falta de ar, frequência respiratória de 28 e saturação de 89 por cento. O que você avalia primeiro?",
  plantao: "Vamos treinar o SBAR. Seu paciente fictício é o senhor João, 2º dia de pós-operatório de colecistectomia. Pode começar pela Situação.",
  entrevista: "Olá! Obrigada por vir. Para começar, me conte um pouco sobre você e por que escolheu a Enfermagem.",
};

export function demoReply(mode: TutorMode, opening: boolean, channel: "texto" | "voz" = "voz") {
  const textAnswer =
    "Ótima pergunta! Aqui vai um exemplo de resposta (modo demonstração):\n\n**Choque hipovolêmico** é a má perfusão causada por perda de volume.\n- **Sinais:** taquicardia, pele fria, enchimento capilar > 2 s\n- **Cuidados:** 2 acessos calibrosos, monitorar diurese, aquecer\n\nQuer que eu faça 3 questões sobre isso?";
  return {
    text: opening
      ? OPENINGS[mode]
      : channel === "texto"
        ? textAnswer
        : "Boa resposta! Este é o modo demonstração: assim que a IA for configurada, eu corrijo de verdade, com base nos seus materiais e nos protocolos oficiais.",
    source: "geral" as const,
    sourceName: null,
    mistake: null,
  };
}

/** Conteúdos de exemplo dos geradores (modo demonstração) */
export const DEMO_GENERATED = {
  questoes: {
    multipla: [
      { tipo: "multipla", enunciado: "Qual é a frequência respiratória normal de um adulto em repouso?", alternativas: ["8 a 10 irpm", "12 a 20 irpm", "22 a 28 irpm", "30 a 40 irpm"], correta: 1, explicacao: "No adulto, o normal é de 12 a 20 incursões respiratórias por minuto. Abaixo é bradipneia; acima, taquipneia.", mnemonico: "“Doze a vinte, respira tranquilo”." },
      { tipo: "multipla", enunciado: "Qual efeito adverso exige monitorar a função renal no uso de gentamicina?", alternativas: ["Hepatotoxicidade", "Nefrotoxicidade", "Hiperglicemia", "Fotossensibilidade"], correta: 1, explicacao: "Aminoglicosídeos são nefrotóxicos e ototóxicos: monitore diurese, creatinina e audição." },
    ],
    caso: [
      { tipo: "caso", enunciado: "Sr. J., 68 anos, 2º dia de pós-operatório, refere dor 8/10, FC 110 bpm, PA 150×95 mmHg. Qual a prioridade da enfermagem?", alternativas: ["Registrar e reavaliar no próximo turno", "Avaliar a dor, comunicar a equipe e administrar a analgesia prescrita", "Estimular a deambulação imediata", "Suspender a dieta"], correta: 1, explicacao: "Dor intensa com taquicardia e hipertensão exige avaliação e intervenção imediatas, com comunicação à equipe." },
    ],
    calculo: [
      { tipo: "calculo", enunciado: "Prescrição: 500 mL de SF 0,9% em 8 horas. Quantas gotas por minuto?", alternativas: ["14 gotas/min", "21 gotas/min", "42 gotas/min", "63 gotas/min"], correta: 1, explicacao: "Gotas/min = V ÷ (T × 3) = 500 ÷ (8 × 3) = 500 ÷ 24 ≈ 20,8 → 21 gotas/min." },
    ],
    discursiva: [
      { tipo: "discursiva", enunciado: "Explique o que é a passagem de plantão pelo método SBAR e por que ela aumenta a segurança do paciente.", resposta_esperada: "Situação, Breve histórico, Avaliação e Recomendação; padroniza a comunicação, evita omissões e erros.", explicacao: "O SBAR organiza a informação em quatro partes, reduzindo falhas de comunicação, uma das principais causas de eventos adversos." },
    ],
  },
  corrigir: { nota: 8, correta: true, comentario: "Muito bem! Você explicou as quatro partes do SBAR. Para ficar completa, diga que ele reduz falhas de comunicação, uma causa importante de eventos adversos. (Exemplo do modo demonstração.)" },
  flashcards: [
    { frente: "Valor normal de saturação de O₂ em adulto saudável?", verso: "95% a 100%." },
    { frente: "Fórmula de gotejamento em macrogotas?", verso: "Gotas/min = volume (mL) ÷ (tempo em horas × 3)." },
    { frente: "O que significa a sigla SAE?", verso: "Sistematização da Assistência de Enfermagem (Resolução COFEN 736/2024)." },
  ],
  resumo: {
    titulo: "Choque e reposição volêmica (exemplo)",
    topicos: [
      { titulo: "O que é choque", pontos: ["Má perfusão tecidual", "Oferta de O₂ menor que a necessidade"] },
      { titulo: "Sinais de alerta", pontos: ["Taquicardia", "Pele fria e pegajosa", "Enchimento capilar > 2 s", "Queda da diurese"] },
      { titulo: "Cuidados de enfermagem", pontos: ["Dois acessos calibrosos", "Monitorar sinais vitais e diurese", "Aquecer o paciente"] },
    ],
    pegadinhas: ["PA normal não exclui choque no início", "Diurese é um ótimo indicador de perfusão"],
  },
  mapa: {
    centro: "SAE (exemplo)",
    ramos: [
      { titulo: "Histórico", itens: ["Anamnese", "Exame físico"] },
      { titulo: "Diagnóstico", itens: ["NANDA-I", "Problema + causa"] },
      { titulo: "Planejamento", itens: ["Metas", "Prioridades"] },
      { titulo: "Implementação", itens: ["Prescrição de enfermagem"] },
      { titulo: "Avaliação", itens: ["Resultados", "Reavaliar o plano"] },
    ],
  },
  roteiro: {
    tipo: "roteiro",
    titulo: "Roteiro: P2 de Farmacologia (exemplo)",
    visao_geral: "A prova costuma cobrar mecanismo de ação, efeitos adversos e cuidados de enfermagem. Comece pelos antimicrobianos, que têm mais peso.",
    topicos: [
      { titulo: "Antimicrobianos", prioridade: "alta", o_que_saber: ["Classes e exemplos", "Nefro e ototoxicidade dos aminoglicosídeos", "Cuidados na administração EV"], perguntas: ["Por que monitorar a creatinina na gentamicina?"] },
      { titulo: "Analgésicos e AINEs", prioridade: "alta", o_que_saber: ["Escada analgésica da OMS", "Riscos gástricos e renais dos AINEs"], perguntas: ["Qual o principal efeito adverso dos AINEs?"] },
      { titulo: "Cálculo de medicação", prioridade: "media", o_que_saber: ["Gotejamento macro e micro", "Regra de três da dose"], perguntas: ["500 mL em 8 h dá quantas gotas/min?"] },
    ],
    dicas: ["Faça 10 questões por dia", "Revise o banco de erros na véspera", "Durma bem antes da prova"],
  },
  diario: {
    resumo: "Que semana intensa! Você praticou sinais vitais, acompanhou punções e foi se soltando na comunicação com a equipe. (Exemplo do modo demonstração.)",
    aprendizados: ["Aferição de sinais vitais com segurança", "Organização da medicação pelos 9 certos"],
    melhorar: ["Treinar a fixação do cateter periférico", "Registrar a evolução logo após o cuidado"],
  },
};
