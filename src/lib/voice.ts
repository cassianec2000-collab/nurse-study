"use client";
/**
 * VOZ NO NAVEGADOR
 * - Falar: usa a melhor voz em português instalada no celular/computador (grátis).
 * - Ouvir: grava o microfone; o áudio vai para o servidor virar texto.
 */
import { pickBestVoice, splitSentences } from "./voice-rules";

/* ------------------------- Falar ------------------------- */

let cachedVoice: SpeechSynthesisVoice | null | undefined;

function getVoice(): Promise<SpeechSynthesisVoice | null> {
  if (cachedVoice !== undefined) return Promise.resolve(cachedVoice);
  return new Promise((resolve) => {
    const choose = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return false;
      cachedVoice = pickBestVoice(voices);
      resolve(cachedVoice);
      return true;
    };
    if (choose()) return;
    window.speechSynthesis.addEventListener("voiceschanged", () => choose(), { once: true });
    setTimeout(() => {
      if (cachedVoice === undefined) {
        cachedVoice = null;
        resolve(null);
      }
    }, 1500);
  });
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

let speaking = false;

/** Fala o texto, frase por frase. Resolve quando termina (ou se for interrompido). */
export async function speak(text: string): Promise<void> {
  if (!canSpeak()) return;
  const voice = await getVoice();
  window.speechSynthesis.cancel();
  speaking = true;
  for (const sentence of splitSentences(text)) {
    await new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(sentence);
      u.lang = "pt-BR";
      if (voice) u.voice = voice;
      u.rate = 1.02;
      u.pitch = 1.05;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    });
    if (!speaking) break;
  }
  speaking = false;
}

export function stopSpeaking() {
  speaking = false;
  if (canSpeak()) window.speechSynthesis.cancel();
}

/* ------------------------- Ouvir ------------------------- */

export const MAX_RECORD_SECONDS = 60;

export type Recording = { blob: Blob; seconds: number };

export function canRecord(): boolean {
  return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
}

function bestMimeType(): string | undefined {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return options.find((t) => MediaRecorder.isTypeSupported(t));
}

/**
 * Começa a gravar. Devolve funções para parar e para ler o volume (para animar as ondas).
 * Para sozinho depois de 60 segundos.
 */
export async function startRecording(onAutoStop: () => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mimeType = bestMimeType();
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32000 } : undefined);
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const started = Date.now();
  recorder.start(250);

  // Volume do microfone em tempo real (0 a 1)
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const buffer = new Uint8Array(analyser.frequencyBinCount);
  const level = () => {
    analyser.getByteFrequencyData(buffer);
    return Math.min(1, buffer.reduce((s, v) => s + v, 0) / buffer.length / 90);
  };

  const timer = setTimeout(onAutoStop, MAX_RECORD_SECONDS * 1000);

  const stop = () =>
    new Promise<Recording>((resolve) => {
      clearTimeout(timer);
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
        resolve({ blob: new Blob(parts, { type: recorder.mimeType || "audio/webm" }), seconds: (Date.now() - started) / 1000 });
      };
      if (recorder.state !== "inactive") recorder.stop();
    });

  const cancel = () => {
    clearTimeout(timer);
    if (recorder.state !== "inactive") recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  };

  return { stop, cancel, level };
}
