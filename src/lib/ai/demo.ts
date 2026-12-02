/**
 * Respostas de exemplo do tutor (quando a IA ainda não está configurada).
 */
import type { TutorMode } from "./prompt";

const OPENINGS: Record<TutorMode, string> = {
  simulado: "Oi! Vamos ao simulado oral. Primeira pergunta: quais são os valores normais de frequência respiratória no adulto?",
  explique: "Oi! Me diga qual assunto você quer entender hoje, que eu explico de um jeito simples.",
  relampago: "Revisão relâmpago valendo! O que significa a sigla SAE?",
  caso: "Caso clínico: dona Maria, 72 anos, chega ao pronto-socorro com falta de ar, frequência respiratória de 28 e saturação de 89 por cento. O que você avalia primeiro?",
  plantao: "Vamos treinar o SBAR. Seu paciente fictício é o senhor João, 2º dia de pós-operatório de colecistectomia. Pode começar pela Situação.",
};

export function demoReply(mode: TutorMode, opening: boolean) {
  return {
    text: opening
      ? OPENINGS[mode]
      : "Boa resposta! Este é o modo demonstração: assim que a IA for configurada, eu corrijo de verdade, com base nos seus materiais e nos protocolos oficiais.",
    source: "geral" as const,
    sourceName: null,
    mistake: null,
  };
}
