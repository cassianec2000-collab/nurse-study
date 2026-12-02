/** Glicemia, exames e sintomas: listas e faixas de referência (informativas). */

export const MOMENTOS_GLICEMIA = [
  { id: "jejum", nome: "Jejum" },
  { id: "antes", nome: "Antes de comer" },
  { id: "depois", nome: "2 h depois de comer" },
  { id: "dormir", nome: "Antes de dormir" },
  { id: "outro", nome: "Outro momento" },
] as const;

export type GlicemiaNivel = "baixa" | "alvo" | "acima" | "alta";

/** Faixas usadas pela Sociedade Brasileira de Diabetes para quem tem diabetes (referência geral) */
export function classificarGlicemia(valor: number, momento: string): GlicemiaNivel {
  if (valor < 70) return "baixa";
  if (valor > 250) return "alta";
  const limite = momento === "depois" ? 180 : 130;
  return valor <= limite ? "alvo" : "acima";
}

export const NIVEL_INFO: Record<GlicemiaNivel, { texto: string; emoji: string }> = {
  baixa: { texto: "Baixinha", emoji: "🔻" },
  alvo: { texto: "No alvo", emoji: "💚" },
  acima: { texto: "Um pouco acima", emoji: "🟡" },
  alta: { texto: "Alta", emoji: "🔺" },
};

export const EXAMES_COMUNS = [
  { nome: "Glicemia de jejum", unidade: "mg/dL" },
  { nome: "Hemoglobina glicada (HbA1c)", unidade: "%" },
  { nome: "Colesterol total", unidade: "mg/dL" },
  { nome: "HDL", unidade: "mg/dL" },
  { nome: "LDL", unidade: "mg/dL" },
  { nome: "Triglicerídeos", unidade: "mg/dL" },
  { nome: "TSH", unidade: "mUI/L" },
  { nome: "Vitamina D", unidade: "ng/mL" },
  { nome: "Vitamina B12", unidade: "pg/mL" },
  { nome: "Ferritina", unidade: "ng/mL" },
  { nome: "Creatinina", unidade: "mg/dL" },
  { nome: "TGO / TGP", unidade: "U/L" },
  { nome: "Amilase / Lipase", unidade: "U/L" },
];

export const SINTOMAS = [
  { id: "nausea", nome: "Enjoo", emoji: "🤢" },
  { id: "azia", nome: "Azia / refluxo", emoji: "🔥" },
  { id: "intestino-preso", nome: "Intestino preso", emoji: "🧱" },
  { id: "diarreia", nome: "Diarreia", emoji: "💨" },
  { id: "cansaco", nome: "Cansaço", emoji: "😴" },
  { id: "dor-cabeca", nome: "Dor de cabeça", emoji: "🤕" },
  { id: "sem-fome", nome: "Sem fome", emoji: "🍽️" },
  { id: "bem", nome: "Me sentindo bem!", emoji: "🌈" },
];

export const SUPLEMENTOS_SUGERIDOS = ["Multivitamínico", "Vitamina D", "Vitamina B12", "Ômega 3", "Whey protein", "Magnésio", "Ferro", "Colágeno", "Fibras"];

export const DICAS_DIETA = [
  { titulo: "Proteína primeiro 💪", texto: "Comece o prato pela proteína (frango, ovo, peixe, carne, feijão, iogurte). Ela ajuda a manter os músculos enquanto o peso desce." },
  { titulo: "Porções pequenas 🍽️", texto: "Com o remédio a fome diminui: prefira pratos menores e coma devagar, parando quando estiver satisfeita." },
  { titulo: "Água ao longo do dia 💧", texto: "Beba aos pouquinhos, entre as refeições. Ajuda no intestino e evita dor de cabeça." },
  { titulo: "Fibras são amigas 🥦", texto: "Verduras, legumes, frutas com casca, aveia e linhaça ajudam o intestino a funcionar." },
  { titulo: "Enjoo? 🍋", texto: "Evite frituras e comidas muito gordurosas, coma em menor quantidade e não deite logo depois de comer." },
  { titulo: "Doces e álcool com moderação 🍷", texto: "Podem piorar enjoo e atrapalhar a glicemia. Se for comer, em pouca quantidade e junto de uma refeição." },
];
