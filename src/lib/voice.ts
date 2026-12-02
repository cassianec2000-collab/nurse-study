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

/* ---- Voz natural (nuvem) ---- */
let audioEl: HTMLAudioElement | null = null;
const SILENCE = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq";

/** Chamar dentro de um toque da pessoa: libera o som no iPhone/Android para tocar depois */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!audioEl) audioEl = new Audio();
  if (!audioEl.paused) return; // já está tocando: já foi liberado
  audioEl.src = SILENCE;
  audioEl.play().catch(() => {});
}

/** Tenta tocar a voz natural do servidor. Devolve false se não estiver disponível. */
async function speakNatural(text: string): Promise<boolean> {
  try {
    const res = await fetch("/api/falar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    if (res.status !== 200) return false;
    const url = URL.createObjectURL(await res.blob());
    if (!audioEl) audioEl = new Audio();
    const el = audioEl;
    await new Promise<void>((resolve) => {
      el.onended = el.onerror = el.onpause = el.onabort = () => resolve();
      el.src = url;
      el.play().catch(() => resolve());
    });
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

/** Fala o texto: voz natural se disponível; senão, a voz do celular. */
export async function speak(text: string, natural = false): Promise<void> {
  speaking = true;
  if (natural && (await speakNatural(text))) {
    speaking = false;
    return;
  }
  if (!speaking) return; // interrompida enquanto carregava
  await speakDevice(text);
}

/** Fala com a voz instalada no celular, frase por frase. */
async function speakDevice(text: string): Promise<void> {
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
  if (audioEl && !audioEl.paused) audioEl.pause();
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

/* ------------- Ouvir pelo navegador (quando a IA não transcreve áudio) ------------- */

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getRecognitionClass(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canBrowserListen(): boolean {
  return getRecognitionClass() !== null;
}

/**
 * Começa a ouvir com o reconhecimento de voz do navegador (pt-BR).
 * onText recebe o texto parcial enquanto a pessoa fala. stop() devolve o texto final.
 */
export function startBrowserListening(onText: (text: string) => void, onError: (message: string) => void, onAutoStop: () => void) {
  const Rec = getRecognitionClass()!;
  const rec = new Rec();
  rec.lang = "pt-BR";
  rec.continuous = true;
  rec.interimResults = true;
  let finalText = "";
  let interim = "";
  let stopping = false;
  let resolveStop: ((t: string) => void) | null = null;

  rec.onresult = (e) => {
    interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript + " ";
      else interim += r[0].transcript;
    }
    onText((finalText + interim).trim());
  };
  rec.onerror = (e) => {
    if (e.error === "no-speech" || e.error === "aborted") return;
    stopping = true;
    if (e.error === "not-allowed" || e.error === "service-not-allowed") onError("Permita o uso do microfone nas configurações do navegador, ou responda por texto.");
    else if (e.error === "network") onError("O reconhecimento de voz precisa de internet. Confira sua conexão.");
    else onError("Não consegui ouvir agora. Tente de novo ou responda por texto.");
  };
  rec.onend = () => {
    // Alguns celulares param sozinhos depois de uma pausa: continuamos ouvindo
    if (!stopping) {
      try {
        rec.start();
        return;
      } catch {}
    }
    resolveStop?.((finalText + interim).trim());
  };
  rec.start();
  const timer = setTimeout(onAutoStop, MAX_RECORD_SECONDS * 1000);

  return {
    stop: () =>
      new Promise<string>((resolve) => {
        clearTimeout(timer);
        stopping = true;
        resolveStop = resolve;
        try {
          rec.stop();
        } catch {
          resolve((finalText + interim).trim());
        }
      }),
    cancel: () => {
      clearTimeout(timer);
      stopping = true;
      try {
        rec.abort();
      } catch {}
    },
  };
}
