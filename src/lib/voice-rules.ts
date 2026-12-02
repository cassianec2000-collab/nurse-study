/**
 * Regras de voz que não dependem do navegador (testáveis).
 */

type VoiceLike = { name: string; lang: string; localService?: boolean };

/** Nota de cada voz: preferimos pt-BR e vozes "naturais/neurais" */
export function scoreVoice(v: VoiceLike): number {
  const lang = v.lang.toLowerCase().replace("_", "-");
  if (!lang.startsWith("pt")) return -1;
  let score = lang === "pt-br" ? 100 : 40;
  const name = v.name.toLowerCase();
  if (/natural|neural|online|premium|enhanced|aprimorad/.test(name)) score += 30;
  if (/google/.test(name)) score += 20;
  if (/luciana|francisca|thalita|vitória|vitoria|camila|fernanda|leila|maria/.test(name)) score += 15; // vozes femininas conhecidas
  if (/compact|eloquence/.test(name)) score -= 20;
  return score;
}

export function pickBestVoice<T extends VoiceLike>(voices: T[]): T | null {
  let best: T | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const s = scoreVoice(v);
    if (s > bestScore) {
      best = v;
      bestScore = s;
    }
  }
  return best;
}

/** Divide em frases (o Chrome corta falas muito longas) */
export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text]).map((s) => s.trim()).filter(Boolean);
}
