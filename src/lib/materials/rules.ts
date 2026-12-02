/**
 * REGRAS DOS MATERIAIS (sem depender de tela, por isso são testáveis)
 * - que tipos de arquivo aceitamos e limites de tamanho;
 * - limpeza do texto extraído;
 * - leitura do texto de slides (PPTX) e documentos (DOCX);
 * - sugestão automática de disciplina por palavras-chave.
 */
import { DISCIPLINES } from "../sample-data";

/** Limites para manter o app gratuito (o plano grátis do Supabase tem 1 GB no total) */
export const MAX_FILE_MB = 20;
export const MAX_USER_STORAGE_MB = 150;
export const MAX_TEXT_CHARS = 1_000_000;
/** OCR é lento: limitamos quantas páginas escaneadas lemos por PDF */
export const MAX_OCR_PAGES = 40;

export type MaterialKind = "pdf" | "foto" | "slides" | "documento" | "texto";

export const ACCEPT =
  ".pdf,.png,.jpg,.jpeg,.webp,.pptx,.docx,.txt,.md,application/pdf,image/png,image/jpeg,image/webp";

/** Descobre o tipo pelo nome/formato do arquivo. Devolve null se não for suportado. */
export function detectKind(fileName: string, mime = ""): MaterialKind | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  if (ext === "pdf" || mime === "application/pdf") return "pdf";
  if (["png", "jpg", "jpeg", "webp"].includes(ext) || /^image\/(png|jpe?g|webp)$/.test(mime)) return "foto";
  if (ext === "pptx") return "slides";
  if (ext === "docx") return "documento";
  if (["txt", "md"].includes(ext) || mime === "text/plain" || mime === "text/markdown") return "texto";
  return null;
}

/** Mensagem gentil para formatos que não lemos */
export function unsupportedMessage(fileName: string): string {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  if (ext === "ppt") return "Slides no formato antigo (.ppt): abra no PowerPoint e salve como .pptx ou PDF.";
  if (ext === "doc") return "Documento no formato antigo (.doc): salve como .docx ou PDF.";
  if (ext === "heic" || ext === "heif") return "Foto em HEIC: no iPhone, use “Tirar foto” aqui no app ou envie como JPG.";
  return "Formato não suportado. Envie PDF, foto (JPG/PNG), slides (.pptx), Word (.docx) ou texto (.txt).";
}

/** Título a partir do nome do arquivo: "aula_3-antibioticos.pdf" → "aula 3 antibioticos" */
export function titleFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return (base || "Material sem nome").slice(0, 120);
}

/** Nome seguro para guardar o arquivo (sem acentos, espaços ou símbolos) */
export function safeStorageName(fileName: string): string {
  const ext = (fileName.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "arquivo"}.${ext || "bin"}`;
}

/** Limpa o texto: tira espaços repetidos, junta hifenização de fim de linha, limita o tamanho */
export function cleanText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/(\p{L})-\n(\p{L})/gu, "$1$2") // "medica-\nmento" → "medicamento"
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

/** Desfaz os códigos especiais do XML (&amp; → &) */
function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");
}

/**
 * Texto de um XML do Office.
 * PPTX usa <a:p> (parágrafo) e <a:t> (texto); DOCX usa <w:p> e <w:t>.
 */
export function officeXmlToText(xml: string, ns: "a" | "w"): string {
  const paragraphs = xml.split(new RegExp(`</${ns}:p>`));
  const lines = paragraphs.map((p) => {
    const parts = [...p.matchAll(new RegExp(`<${ns}:t(?:\\s[^>]*)?>([^<]*)</${ns}:t>`, "g"))].map((m) => decodeXml(m[1]));
    return parts.join("");
  });
  return lines.filter((l) => l.trim()).join("\n");
}

/** Ordena "ppt/slides/slide10.xml" depois de "slide9.xml" (ordem numérica) */
export function sortSlidePaths(paths: string[]): string[] {
  const num = (p: string) => Number(p.match(/slide(\d+)\.xml$/)?.[1] ?? 0);
  return paths.filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a, b) => num(a) - num(b));
}

/** Palavras-chave por disciplina, para sugerir onde guardar o material */
const KEYWORDS: Record<string, string[]> = {
  anatomia: ["anatomia", "osso", "músculo", "musculo", "articulação", "esqueleto", "vértebra"],
  fisiologia: ["fisiologia", "potencial de ação", "homeostase", "débito cardíaco", "filtração glomerular"],
  farmacologia: ["fármaco", "farmaco", "farmacologia", "antibiótico", "antibiotico", "dose", "posologia", "efeito adverso", "farmacocinética", "mg/kg"],
  fundamentos: ["sinais vitais", "curativo", "higiene", "sondagem", "punção", "técnica asséptica", "mudança de decúbito"],
  semiologia: ["semiologia", "anamnese", "exame físico", "ausculta", "palpação", "percussão", "inspeção"],
  "saude-mulher": ["pré-natal", "pre-natal", "gestante", "gestação", "puerpério", "parto", "mama", "colo do útero"],
  "saude-crianca": ["criança", "pediatria", "recém-nascido", "lactente", "puericultura", "aleitamento", "vacinação infantil"],
  "saude-idoso": ["idoso", "envelhecimento", "geriatria", "gerontologia", "quedas em idosos"],
  urgencia: ["urgência", "emergência", "parada cardiorrespiratória", "pcr", "trauma", "choque", "rcp", "samu", "glasgow"],
  "saude-mental": ["saúde mental", "psiquiatria", "caps", "depressão", "ansiedade", "esquizofrenia", "suicídio"],
  "clinica-medica": ["clínica médica", "diabetes", "hipertensão", "insuficiência cardíaca", "dpoc", "pneumonia"],
  "clinica-cirurgica": ["pós-operatório", "pré-operatório", "ferida operatória", "cirurgia", "dreno"],
  "centro-cirurgico": ["centro cirúrgico", "instrumentação", "sala operatória", "anestesia", "rpa", "cme", "esterilização"],
  uti: ["uti", "terapia intensiva", "ventilação mecânica", "sedação", "droga vasoativa", "intubação"],
  epidemiologia: ["epidemiologia", "incidência", "prevalência", "notificação", "vigilância", "indicador"],
  microbiologia: ["bactéria", "vírus", "fungo", "microbiologia", "gram", "cultura", "infecção hospitalar"],
  etica: ["ética", "cofen", "coren", "código de ética", "legislação", "lei do exercício", "sigilo"],
};

/** Sugere a disciplina mais provável pelo texto (ou null se não tiver pistas) */
export function suggestDiscipline(text: string): string | null {
  const sample = text.slice(0, 50_000).toLowerCase();
  let best: { slug: string; score: number } | null = null;
  for (const [slug, words] of Object.entries(KEYWORDS)) {
    const score = words.reduce((sum, w) => sum + (sample.split(w).length - 1), 0);
    if (score > 0 && (!best || score > best.score)) best = { slug, score };
  }
  return best && best.score >= 2 ? (DISCIPLINES.find((d) => d.slug === best.slug)?.name ?? null) : null;
}

/** "12,4 MB" */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}
