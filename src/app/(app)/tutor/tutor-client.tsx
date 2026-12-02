"use client";

/**
 * TUTOR (chat inteligente)
 * - Padrão: conversa por TEXTO, com respostas organizadas (negrito, listas).
 * - Microfone ao lado da caixa de texto: dita a mensagem (você revisa e envia).
 * - Botão "Ouvir" em cada resposta: o tutor lê em voz alta quando você quiser.
 * - "Modo voz" (opcional): conversa falada, com respostas curtas e lidas automaticamente.
 */
import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import {
  BookOpenText,
  Check,
  Copy,
  Globe2,
  Layers,
  ListChecks,
  LoaderCircle,
  MessageSquareText,
  Mic,
  NotebookPen,
  Paperclip,
  Play,
  Route,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { Card, Disclaimer, ErrorNote, Pill, btn, cx } from "@/components/ui";
import { LogoMark } from "@/components/logo";
import { RichText } from "@/components/rich-text";
import { readApi } from "@/lib/api-client";
import { TUTOR_MODES } from "@/lib/sample-data";
import { logStudy, resolveMistake } from "@/lib/actions";
import {
  canBrowserListen,
  canRecord,
  canSpeak,
  speak,
  startBrowserListening,
  startRecording,
  stopSpeaking,
  unlockAudio,
  MAX_RECORD_SECONDS,
} from "@/lib/voice";
import type { Mistake } from "@/lib/data";

type Status = "parado" | "ouvindo" | "transcrevendo" | "pensando" | "falando";
type Message = { id: string; from: "tutor" | "student"; text: string; source?: "material" | "geral"; sourceName?: string | null };
type Scope = { type: "geral" | "material" | "disciplina"; value: string };

/** Hora atual (fora do componente; usada só em cliques) */
const now = () => Date.now();
const BARS = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5, 0.85, 0.6, 0.4, 0.75];

/** Atalhos: preenchem a caixa de texto com um pedido pronto */
const SHORTCUTS = [
  { icon: NotebookPen, label: "Resumir um tema", text: "Faça um resumo para prova sobre: " },
  { icon: Layers, label: "Criar flashcards", text: "Crie 8 flashcards (Frente / Verso) sobre: " },
  { icon: ListChecks, label: "3 questões", text: "Faça 3 questões de múltipla escolha, com gabarito comentado, sobre: " },
  { icon: Route, label: "Roteiro para a prova", text: "Monte um roteiro de estudo para a minha prova de " },
  { icon: Sparkles, label: "Explicar simples", text: "Me explique de um jeito bem simples: " },
];

function Wave({ active, level, live }: { active: boolean; level: number; live: boolean }) {
  return (
    <div className="flex h-12 items-center justify-center gap-1.5" aria-hidden>
      {BARS.map((h, i) => (
        <span
          key={i}
          className={cx("w-1.5 rounded-full bg-gradient-to-t from-[#9b7cf0] to-[#e27fae] transition-transform duration-75", active && !live && "wave-bar")}
          style={{
            height: `${h * 100}%`,
            animationDelay: `${(i % 5) * 0.12}s`,
            transform: active && !live ? undefined : `scaleY(${live ? Math.max(0.2, Math.min(1, level * 1.6 * h + 0.15)) : 0.25})`,
            opacity: active ? 1 : 0.5,
          }}
        />
      ))}
    </div>
  );
}

function storageKey(mode: string) {
  return `ns-chat-${mode}`;
}

export function TutorClient({
  studentInitial,
  materials,
  mistakes: initialMistakes,
  initialScope,
  naturalVoice,
  initialMode,
  focus: initialFocus,
  browserStt,
  initialVoice,
}: {
  studentInitial: string;
  materials: { id: string; title: string; discipline: string }[];
  mistakes: Mistake[];
  initialScope: Scope;
  naturalVoice: boolean;
  initialMode: string;
  focus: string | null;
  /** true quando a IA não transcreve áudio (ex.: Gemini): o navegador ouve e transcreve */
  browserStt: boolean;
  initialVoice: boolean;
}) {
  const [mode, setMode] = useState<string>(initialMode);
  const [focus, setFocus] = useState<string | null>(initialFocus);
  const [scope, setScope] = useState<Scope>(initialScope);
  const [voiceMode, setVoiceMode] = useState(initialVoice);
  const [status, setStatus] = useState<Status>("parado");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [liveText, setLiveText] = useState("");
  const [mistakes, setMistakes] = useState(initialMistakes);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const recorder = useRef<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const listener = useRef<ReturnType<typeof startBrowserListening> | null>(null);
  const dictating = useRef(false);
  const sessionStart = useRef<number | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const voiceRef = useRef(voiceMode);
  const onMicRef = useRef<() => void>(() => {});

  useEffect(() => {
    voiceRef.current = voiceMode;
  }, [voiceMode]);

  const disciplines = [...new Set(materials.map((m) => m.discipline))];
  const currentMode = TUTOR_MODES.find((m) => m.id === mode) ?? TUTOR_MODES[0];
  const scopeLabel =
    scope.type === "material" ? (materials.find((m) => m.id === scope.value)?.title ?? "Material") : scope.type === "disciplina" ? `${scope.value} (todos)` : "Conhecimento geral";
  const busy = status === "transcrevendo" || status === "pensando";

  // Recupera a última conversa deste modo (fica só neste aparelho)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey(mode));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- conversa guardada no navegador
      setMessages(saved ? (JSON.parse(saved) as Message[]).slice(-40) : []);
    } catch {
      setMessages([]);
    }
  }, [mode]);

  useEffect(() => {
    try {
      if (messages.length) localStorage.setItem(storageKey(mode), JSON.stringify(messages.slice(-40)));
    } catch {}
    if (messages.length) bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, mode]);

  useEffect(
    () => () => {
      stopSpeaking();
      recorder.current?.cancel();
      listener.current?.cancel();
    },
    [],
  );

  /** Manda a conversa para o servidor e recebe a resposta do tutor */
  async function askTutor(history: Message[]) {
    setStatus("pensando");
    setError(null);
    const channel = voiceRef.current ? "voz" : "texto";
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          channel,
          history: history.map((m) => ({ role: m.from === "tutor" ? "assistant" : "user", content: m.text })),
          materialId: scope.type === "material" ? scope.value : undefined,
          discipline: scope.type === "disciplina" ? scope.value : undefined,
          focus: focus ?? undefined,
        }),
      });
      const data = await readApi<{ text: string; source: "material" | "geral"; sourceName: string | null; mistake: string | null }>(res);
      if (!res.ok || data.error) throw new Error(data.error ?? "A IA não respondeu agora.");
      const reply: Message = { id: crypto.randomUUID(), from: "tutor", text: data.text, source: data.source, sourceName: data.sourceName };
      setMessages((m) => [...m, reply]);
      const mistake = data.mistake;
      if (mistake) setMistakes((list) => (list.some((x) => x.topic === mistake) ? list : [{ id: crypto.randomUUID(), topic: mistake }, ...list].slice(0, 8)));
      if (channel === "voz" && (naturalVoice || canSpeak())) {
        setStatus("falando");
        await speak(reply.text, naturalVoice);
      }
      setStatus("parado");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo deu errado.");
      setStatus("parado");
    }
  }

  function begin() {
    unlockAudio();
    sessionStart.current = now();
    setSavedNote(null);
    askTutor([]);
  }

  function sendStudent(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    unlockAudio();
    if (!sessionStart.current) sessionStart.current = now();
    const next = [...messages, { id: crypto.randomUUID(), from: "student" as const, text: clean }];
    setMessages(next);
    setDraft("");
    askTutor(next);
  }

  /** Para de ouvir e devolve o texto reconhecido */
  async function stopListening(): Promise<string> {
    if (listener.current) {
      const l = listener.current;
      listener.current = null;
      return l.stop();
    }
    if (recorder.current) {
      const rec = recorder.current;
      recorder.current = null;
      const { blob, seconds } = await rec.stop();
      setLevel(0);
      if (seconds < 0.8) return "";
      setStatus("transcrevendo");
      const form = new FormData();
      form.append("audio", blob, "fala");
      form.append("seconds", String(Math.ceil(seconds)));
      const res = await fetch("/api/transcrever", { method: "POST", body: form });
      const data = await readApi<{ text: string }>(res);
      if (!res.ok || data.error) throw new Error(data.error ?? "Não consegui entender.");
      return data.text as string;
    }
    return "";
  }

  /** Começa a ouvir (pelo navegador ou gravando para o servidor transcrever) */
  async function startListening() {
    stopSpeaking();
    setLiveText("");
    if (browserStt) {
      if (!canBrowserListen()) throw new Error("Este navegador não reconhece voz. Use o Chrome (Android) ou o Safari (iPhone), ou escreva.");
      listener.current = startBrowserListening(
        (t) => {
          setLiveText(t);
          if (dictating.current) setDraft(t);
        },
        (msg) => {
          listener.current?.cancel();
          listener.current = null;
          dictating.current = false;
          setStatus("parado");
          setError(msg);
        },
        () => onMicRef.current(),
      );
    } else {
      if (!canRecord()) throw new Error("Seu navegador não permite gravar áudio. Escreva sua mensagem.");
      const rec = await startRecording(() => onMicRef.current());
      recorder.current = rec;
      const tick = () => {
        if (recorder.current !== rec) return;
        setLevel(rec.level());
        requestAnimationFrame(tick);
      };
      tick();
    }
    setStatus("ouvindo");
  }

  /** Botão do microfone: no modo voz conversa; no modo texto dita a mensagem */
  async function onMic() {
    setError(null);
    unlockAudio();
    if (status === "falando") {
      stopSpeaking();
      setStatus("parado");
      return;
    }
    try {
      if (status === "ouvindo") {
        const text = (await stopListening()).trim();
        setLiveText("");
        setStatus("parado");
        if (dictating.current) {
          dictating.current = false;
          if (text) setDraft(text);
          input.current?.focus();
          return;
        }
        if (!text) {
          setError("Não ouvi nada. Toque no microfone, fale e toque de novo para enviar.");
          return;
        }
        sendStudent(text);
        return;
      }
      if (status !== "parado") return;
      dictating.current = !voiceMode;
      await startListening();
    } catch (e) {
      dictating.current = false;
      setStatus("parado");
      setError(e instanceof Error ? e.message : "Não consegui usar o microfone.");
    }
  }
  useEffect(() => {
    onMicRef.current = onMic;
  });

  function resetConversation(clearSaved = false) {
    listener.current?.cancel();
    listener.current = null;
    recorder.current?.cancel();
    recorder.current = null;
    dictating.current = false;
    setLiveText("");
    stopSpeaking();
    setMessages([]);
    setStatus("parado");
    setError(null);
    sessionStart.current = null;
    if (clearSaved) {
      try {
        localStorage.removeItem(storageKey(mode));
      } catch {}
    }
  }

  function finishSession() {
    const minutes = sessionStart.current ? Math.max(1, Math.round((now() - sessionStart.current) / 60000)) : 0;
    resetConversation(true);
    if (minutes > 0) {
      startTransition(async () => {
        const r = await logStudy(Math.min(minutes, 180), "tutor");
        setSavedNote(r?.ok ? `Conversa encerrada: +${minutes} min na sua meta do dia. 💜` : "Conversa encerrada.");
      });
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendStudent(draft);
    }
  }

  const listening = status === "ouvindo";

  return (
    <div className="rise">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-4xl">Tutor</h1>
          <p className="mt-1 text-muted">Converse por texto ou por voz. Peça explicações, resumos, flashcards, questões e roteiros.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            if (status === "falando") setStatus("parado");
            setVoiceMode((v) => !v);
          }}
          aria-pressed={voiceMode}
          className={cx(
            "inline-flex min-h-11 items-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition",
            voiceMode ? "border-primary bg-primary text-on-primary" : "border-line bg-surface hover:bg-surface-2",
          )}
        >
          {voiceMode ? <Mic size={18} aria-hidden /> : <MessageSquareText size={18} aria-hidden />}
          {voiceMode ? "Modo voz ligado" : "Modo texto"}
        </button>
      </header>

      {/* Modos */}
      <div role="radiogroup" aria-label="Modo de estudo" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {TUTOR_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            disabled={busy || listening}
            onClick={() => {
              if (m.id === mode) return;
              resetConversation();
              setMode(m.id);
            }}
            className={cx(
              "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition disabled:opacity-60",
              mode === m.id ? "border-primary bg-primary text-on-primary shadow-soft" : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">{currentMode.hint}</p>
      {focus && (
        <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary-text">
          Tema: {focus}
          <button
            type="button"
            onClick={() => {
              setFocus(null);
              resetConversation();
            }}
            className="rounded-full px-1 hover:bg-surface"
            aria-label="Tirar o tema"
          >
            ×
          </button>
        </p>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* Conversa */}
        <Card className="flex min-h-[520px] flex-col p-0">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-sm">
            <Paperclip size={16} className="shrink-0 text-primary-text" aria-hidden />
            <span className="text-muted">Estudando:</span>
            <span className="truncate font-semibold">{scopeLabel}</span>
            {messages.length > 0 && (
              <span className="ml-auto flex shrink-0 gap-1">
                <button type="button" onClick={finishSession} className="rounded-xl px-2 py-1 text-sm font-semibold text-primary-text hover:bg-primary-soft">
                  Encerrar
                </button>
                <button type="button" onClick={() => resetConversation(true)} className="rounded-xl p-1.5 text-muted hover:bg-surface-2" aria-label="Apagar conversa" title="Apagar conversa">
                  <Trash2 size={16} />
                </button>
              </span>
            )}
          </div>

          <ol className="flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite" aria-label="Conversa">
            {messages.length === 0 && (
              <li className="flex flex-col items-center gap-3 py-6 text-center">
                <LogoMark size={56} />
                {mode === "livre" ? (
                  <>
                    <p className="max-w-sm font-display text-xl font-semibold">Como posso te ajudar a estudar hoje?</p>
                    <p className="max-w-sm text-sm text-muted">Escreva sua dúvida ou escolha um atalho abaixo. 💜</p>
                  </>
                ) : (
                  <>
                    <p className="max-w-xs text-muted">Toque em começar. Eu puxo a conversa!</p>
                    <button type="button" onClick={begin} disabled={busy} className={btn.primary}>
                      <Play size={18} aria-hidden /> Começar {currentMode.label.toLowerCase()}
                    </button>
                  </>
                )}
                {savedNote && <p className="text-sm font-medium text-teal-strong">{savedNote}</p>}
              </li>
            )}
            {messages.map((msg) => (
              <li key={msg.id} className={cx("flex gap-3", msg.from === "student" && "flex-row-reverse")}>
                {msg.from === "tutor" ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                    <LogoMark size={24} />
                  </span>
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink font-semibold text-pink-strong">{studentInitial}</span>
                )}
                <div className={cx("min-w-0 max-w-[88%]", msg.from === "student" && "text-right")}>
                  {msg.from === "tutor" ? (
                    <RichText text={msg.text} className="inline-block rounded-3xl rounded-tl-md bg-surface-2 px-4 py-3 text-left leading-relaxed" />
                  ) : (
                    <p className="inline-block whitespace-pre-wrap rounded-3xl rounded-tr-md bg-primary px-4 py-3 text-left leading-relaxed text-on-primary">{msg.text}</p>
                  )}
                  {msg.from === "tutor" && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {msg.source === "material" ? (
                        <Pill tone="teal">
                          <BookOpenText size={13} aria-hidden /> Do seu material{msg.sourceName ? `: ${msg.sourceName}` : ""}
                        </Pill>
                      ) : msg.source ? (
                        <Pill tone="amber">
                          <Globe2 size={13} aria-hidden /> Conhecimento geral
                        </Pill>
                      ) : null}
                      <button
                        type="button"
                        onClick={async () => {
                          unlockAudio();
                          setStatus("falando");
                          await speak(msg.text.replace(/\*\*/g, ""), naturalVoice);
                          setStatus("parado");
                        }}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-muted hover:bg-surface-2 hover:text-ink"
                      >
                        <Volume2 size={14} aria-hidden /> Ouvir
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(msg.text.replace(/\*\*/g, ""));
                            setCopied(msg.id);
                            setTimeout(() => setCopied(null), 1500);
                          } catch {}
                        }}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-muted hover:bg-surface-2 hover:text-ink"
                      >
                        {copied === msg.id ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} {copied === msg.id ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
            {busy && (
              <li className="flex items-center gap-2 text-sm text-muted">
                <LoaderCircle size={16} className="animate-spin" aria-hidden /> {status === "transcrevendo" ? "Entendendo o que você disse…" : "Pensando…"}
              </li>
            )}
          </ol>

          {error && (
            <div className="px-5 pb-3">
              <ErrorNote title="Ops!">{error}</ErrorNote>
            </div>
          )}

          <div ref={bottom} className="scroll-mb-28 border-t border-line p-4 sm:p-5 lg:scroll-mb-6">
            {voiceMode ? (
              /* ---------- Modo voz ---------- */
              <div className="flex flex-col items-center gap-3">
                <Wave active={listening || status === "falando"} level={level} live={listening && !browserStt} />
                {listening && browserStt && <p className="min-h-6 max-w-md text-center text-sm italic text-ink/80">{liveText || "Pode falar…"}</p>}
                <button
                  type="button"
                  onClick={onMic}
                  disabled={busy}
                  aria-label={listening ? "Parar e enviar" : status === "falando" ? "Interromper" : "Falar com o tutor"}
                  className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#9b7cf0] to-[#e27fae] text-white shadow-soft transition active:scale-95 disabled:opacity-60"
                >
                  {listening && <span className="ripple absolute inset-0 rounded-full bg-[#e27fae]" aria-hidden />}
                  {busy ? <LoaderCircle size={32} className="relative animate-spin" /> : listening || status === "falando" ? <Square size={28} className="relative" fill="currentColor" /> : <Mic size={34} className="relative" />}
                </button>
                <p className="text-center text-sm font-medium text-muted" aria-live="polite">
                  {listening ? `Estou ouvindo… toque de novo quando terminar (até ${MAX_RECORD_SECONDS} s)` : status === "falando" ? "Falando… toque para interromper" : "Toque no microfone para falar"}
                </p>
              </div>
            ) : (
              /* ---------- Modo texto ---------- */
              <div className="space-y-3">
                {messages.length < 2 && (
                  <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                    {SHORTCUTS.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => {
                          setDraft(s.text);
                          requestAnimationFrame(() => {
                            input.current?.focus();
                            input.current?.setSelectionRange(s.text.length, s.text.length);
                          });
                        }}
                        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm font-semibold text-primary-text hover:bg-primary-soft"
                      >
                        <s.icon size={15} aria-hidden /> {s.label}
                      </button>
                    ))}
                  </div>
                )}
                {listening && <p className="text-sm font-medium text-pink-strong">🎙️ Ditando… toque no microfone de novo para terminar.</p>}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendStudent(draft);
                  }}
                  className="flex items-end gap-2"
                >
                  <label htmlFor="msg" className="sr-only">
                    Sua mensagem
                  </label>
                  <textarea
                    id="msg"
                    ref={input}
                    rows={1}
                    value={draft}
                    maxLength={4000}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={onKeyDown}
                    onInput={(e) => {
                      const el = e.currentTarget;
                      el.style.height = "auto";
                      el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
                    }}
                    placeholder={mode === "livre" ? "Pergunte qualquer coisa de Enfermagem…" : "Escreva sua resposta…"}
                    className="max-h-44 min-h-12 min-w-0 flex-1 resize-none rounded-2xl border border-line bg-bg px-4 py-3 outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={onMic}
                    disabled={busy}
                    className={cx(
                      "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition",
                      listening ? "bg-pink-strong text-white" : "bg-surface-2 text-muted hover:text-ink",
                    )}
                    aria-label={listening ? "Parar de ditar" : "Ditar com o microfone"}
                  >
                    {listening ? <Square size={18} fill="currentColor" /> : <Mic size={20} />}
                  </button>
                  <button type="submit" disabled={busy || !draft.trim()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary disabled:opacity-50" aria-label="Enviar">
                    {busy ? <LoaderCircle size={20} className="animate-spin" /> : <Send size={20} />}
                  </button>
                </form>
              </div>
            )}
          </div>
        </Card>

        {/* Lateral: fonte do estudo + erros para retomar */}
        <div className="space-y-4">
          <Card>
            <h2 className="font-semibold">O que o tutor usa</h2>
            <div className="mt-3 space-y-3">
              <label className="block">
                <span className="text-sm font-medium text-muted">Fonte</span>
                <select
                  value={scope.type}
                  disabled={busy}
                  onChange={(e) => {
                    const type = e.target.value as Scope["type"];
                    setScope({ type, value: type === "material" ? (materials[0]?.id ?? "") : type === "disciplina" ? (disciplines[0] ?? "") : "" });
                  }}
                  className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-3 outline-none focus:border-primary"
                >
                  <option value="geral">Conhecimento geral</option>
                  <option value="material" disabled={!materials.length}>
                    Estudar só um material
                  </option>
                  <option value="disciplina" disabled={!disciplines.length}>
                    Misturar uma disciplina
                  </option>
                </select>
              </label>
              {scope.type === "material" && (
                <label className="block">
                  <span className="text-sm font-medium text-muted">Material</span>
                  <select value={scope.value} onChange={(e) => setScope({ type: "material", value: e.target.value })} className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-3 outline-none focus:border-primary">
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {scope.type === "disciplina" && (
                <label className="block">
                  <span className="text-sm font-medium text-muted">Disciplina</span>
                  <select value={scope.value} onChange={(e) => setScope({ type: "disciplina", value: e.target.value })} className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-3 outline-none focus:border-primary">
                    {disciplines.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
              )}
              {!materials.length && <p className="text-xs text-muted">Envie materiais na aba Materiais para estudar com eles.</p>}
            </div>
          </Card>
          <Card>
            <h2 className="font-semibold">Erros para retomar</h2>
            <p className="text-sm text-muted">O tutor volta nesses pontos nas próximas conversas.</p>
            {mistakes.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Nenhum por enquanto. 🎉</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {mistakes.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 rounded-xl bg-pink/60 px-3 py-2">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-pink-strong" aria-hidden />
                    <span className="flex-1">{m.topic}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMistakes((l) => l.filter((x) => x.id !== m.id));
                        startTransition(async () => void (await resolveMistake(m.id)));
                      }}
                      className="rounded-lg p-1 text-teal-strong hover:bg-teal"
                      aria-label={`Marcar “${m.topic}” como aprendido`}
                      title="Já aprendi"
                    >
                      <Check size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Disclaimer />
        </div>
      </div>
    </div>
  );
}
