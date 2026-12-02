/**
 * ESCOLHA DOS TRECHOS DO MATERIAL
 * Um PDF inteiro não cabe (nem precisa) em cada pergunta. Dividimos o texto
 * em pedaços e mandamos para a IA só os mais parecidos com a conversa.
 * Isso deixa as respostas mais certeiras e gasta menos da cota gratuita.
 */

export type Chunk = { source: string; text: string };

const STOPWORDS = new Set(
  "a o e de da do das dos em no na nos nas um uma uns umas para por com sem que se é ser são como mais menos ao aos à às ou mas qual quais quando onde porque pra pro isso essa esse esta este eu você me te lhe seu sua meu minha".split(" "),
);

/** Palavras importantes de um texto (sem acento, sem palavras vazias) */
export function keywords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** Divide em pedaços de ~size caracteres, respeitando parágrafos quando possível */
export function chunkText(text: string, source: string, size = 1200): Chunk[] {
  const paragraphs = text.split(/\n{2,}/);
  const chunks: Chunk[] = [];
  let current = "";
  for (const p of paragraphs) {
    if ((current + "\n\n" + p).length > size && current) {
      chunks.push({ source, text: current.trim() });
      current = "";
    }
    if (p.length > size) {
      for (let i = 0; i < p.length; i += size) chunks.push({ source, text: p.slice(i, i + size).trim() });
    } else current += (current ? "\n\n" : "") + p;
  }
  if (current.trim()) chunks.push({ source, text: current.trim() });
  return chunks.filter((c) => c.text.length > 20);
}

/**
 * Escolhe os pedaços mais relevantes para a pergunta, até maxChars no total.
 * Sem pergunta (início da conversa), pega pedaços espalhados pelo material.
 */
export function selectChunks(chunks: Chunk[], query: string, maxChars = 5000): Chunk[] {
  if (chunks.length === 0) return [];
  const q = new Set(keywords(query));
  let ranked: Chunk[];
  if (q.size === 0) {
    const step = Math.max(1, Math.floor(chunks.length / 4));
    ranked = chunks.filter((_, i) => i % step === 0);
  } else {
    ranked = chunks
      .map((c, i) => {
        const words = keywords(c.text);
        const hits = words.filter((w) => q.has(w)).length;
        return { c, score: hits / Math.sqrt(words.length + 1), i };
      })
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .map((x) => x.c);
  }
  const out: Chunk[] = [];
  let total = 0;
  for (const c of ranked) {
    if (total + c.text.length > maxChars) continue;
    out.push(c);
    total += c.text.length;
  }
  return out;
}
