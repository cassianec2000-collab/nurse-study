/** Avaliação do prato: rótulos, selos e leitura segura da resposta da IA. */
import type { PlateAnalysis, Refeicao } from "./types";

export const REFEICOES: { id: Refeicao; nome: string; emoji: string }[] = [
  { id: "cafe", nome: "Café da manhã", emoji: "☕" },
  { id: "lanche-manha", nome: "Lanche", emoji: "🍎" },
  { id: "almoco", nome: "Almoço", emoji: "🍛" },
  { id: "lanche-tarde", nome: "Lanche da tarde", emoji: "🥪" },
  { id: "jantar", nome: "Jantar", emoji: "🍲" },
  { id: "ceia", nome: "Ceia", emoji: "🌙" },
];
export const refeicaoNome = (id: string) => REFEICOES.find((r) => r.id === id)?.nome ?? id;

/** Refeição mais provável pelo horário */
export function guessMeal(now = new Date()): Refeicao {
  const h = now.getHours() + now.getMinutes() / 60;
  if (h < 9.5) return "cafe";
  if (h < 11) return "lanche-manha";
  if (h < 14.5) return "almoco";
  if (h < 18) return "lanche-tarde";
  if (h < 21.5) return "jantar";
  return "ceia";
}

export const SELOS = {
  campeao: { emoji: "🟢", texto: "Prato campeão", cor: "var(--mint-strong)", fundo: "var(--mint)" },
  bom: { emoji: "🟡", texto: "Bom, dá para melhorar", cor: "var(--sun-strong)", fundo: "var(--sun)" },
  ajustar: { emoji: "🟠", texto: "Vamos ajustar", cor: "var(--peach-strong)", fundo: "var(--peach)" },
} as const;

export function seloFromNota(nota: number): PlateAnalysis["selo"] {
  if (nota >= 8) return "campeao";
  if (nota >= 5) return "bom";
  return "ajustar";
}

const num = (v: unknown, max: number): number => {
  const n = typeof v === "string" ? Number(v.replace(",", ".").replace(/[^\d.]/g, "")) : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n * 10) / 10)) : 0;
};
const text = (v: unknown, max = 400): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Lê o JSON da IA (mesmo se vier com ```json ... ``` ou campos faltando) */
export function parsePlateAnalysis(raw: string): PlateAnalysis {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("A IA não devolveu uma avaliação.");
  const o = JSON.parse(match[0]) as Record<string, unknown>;
  const nota = num(o.nota, 10);
  const dicas = Array.isArray(o.dicas) ? o.dicas.map((d) => text(d, 220)).filter(Boolean).slice(0, 4) : [];
  const itens = text(o.itens);
  if (!itens) throw new Error("A IA não reconheceu comida nesta foto.");
  return {
    itens,
    porcao: text(o.porcao, 200),
    proteina_g: num(o.proteina_g, 300),
    calorias: Math.round(num(o.calorias, 5000)),
    carboidratos_g: num(o.carboidratos_g, 500),
    gorduras_g: num(o.gorduras_g, 300),
    fibras_g: num(o.fibras_g, 100),
    nota,
    selo: seloFromNota(nota),
    elogio: text(o.elogio, 300),
    dicas,
  };
}

/** Sugestão de proteína por dia (1,2 g por kg do peso meta), só como referência */
export function proteinGoal(goalWeight: number | null, custom: number | null): number {
  if (custom) return custom;
  return Math.round((goalWeight || 65) * 1.2);
}
