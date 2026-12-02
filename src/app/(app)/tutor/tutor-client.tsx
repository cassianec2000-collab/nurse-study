"use client";

/**
 * TUTOR DE VOZ
 * Toque no microfone → fale → toque de novo → o áudio vira texto → a IA responde → o tutor fala.
 * Também dá para responder por texto e silenciar a voz.
 */
import { useEffect, useRef, useState, useTransition } from "react";
import { BookOpenText, Check, Globe2, Keyboard, LoaderCircle, Mic, Paperclip, Play, Send, Square, Volume2, VolumeX } from "lucide-react";
import { Card, Disclaimer, ErrorNote, Pill, btn, cx } from "@/components/ui";
import { LogoMark } from "@/components/logo";
import { TUTOR_MODES } from "@/lib/sample-data";
import { logStudy, resolveMistake } from "@/lib/actions";
import { canBrowserListen, canRecord, canSpeak, speak, startBrowserListening, startRecording, stopSpeaking, unlockAudio, MAX_RECORD_SECONDS } from "@/lib/voice";
import type { Mistake } from "@/lib/data";

type Status = "parado" | "ouvindo" | "transcrevendo" | "pensando" | "falando";
type Message = { id: string; from: "tutor" | "student"; text: string; source?: "material" | "geral"; sourceName?: string | null };
type Scope = { type: "geral" | "material" | "disciplina"; value: string };

const STATUS_TEXT: Record<Status, string> = {
  parado: "Toque no microfone para falar",
  ouvindo: "Estou ouvindo… toque de novo quando terminar",
  transcrevendo: "Entendendo o que você disse…",
  pensando: "Pensando na resposta…",
  falando: "Falando… toque para interromper",
};

/** Hora atual (fora do componente; usada só em cliques) */
const now = () => Date.now();

const BARS = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5, 0.85, 0.6, 0.4, 0.75];

/** Ondas de áudio: seguem o volume da sua voz ao gravar e se movem quando o tutor fala */
function LiveWave({ status, level }: { status: Status; level: number }) {
  return (
    <div className="flex h-12 items-center justify-center gap-1.5" aria-hidden>
      {BARS.map((h, i) => {
        const scale = status === "ouvindo" ? Math.max(0.2, Math.min(1, level * 1.6 * h + 0.15)) : 0.25;
        return (
          <span
            key={i}
            className={cx("w-1.5 rounded-full bg-gradient-to-t from-[#9b7cf0] to-[#e27fae] transition-transform duration-75", status === "falando" && "wave-bar")}
            style={{
              height: `${h * 100}%`,
              animationDelay: `${(i % 5) * 0.12}s`,
              transform: status === "falando" ? undefined : `scaleY(${scale})`,
              opacity: status === "parado" ? 0.5 : 1,
            }}
          />
        );
      })}
    </div>
  );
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
}: {
  /** true quando a IA não transcreve áudio (ex.: Gemini): o navegador ouve e transcreve */
  browserStt: boolean;
  naturalVoice: boolean;
  initialMode: string;
  focus: string | null;
  studentInitial: string;
  materials: { id: string; title: string; discipline: string }[];
  mistakes: Mistake[];
  initialScope: Scope;
}) {
  const [mode, setMode] = useState<string>(initialMode);
  const [focus, setFocus] = useState<string | null>(initialFocus);
  const [scope, setScope] = useState<Scope>(initialScope);
  const [status, setStatus] = useState<Status>("parado");
  const [muted, setMuted] = useState(false);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [mistakes, setMistakes] = useState(initialMistakes);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const recorder = useRef<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const listener = useRef<ReturnType<typeof startBrowserListening> | null>(null);
  const [liveText, setLiveText] = useState("");
  const sessionStart = useRef<number | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const mutedRef = useRef(muted);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const disciplines = [...new Set(materials.map((m) => m.discipline))];
  const currentMode = TUTOR_MODES.find((m) => m.id === mode)!;
  const scopeLabel =
    scope.type === "material" ? (materials.find((m) => m.id === scope.value)?.title ?? "Material") : scope.type === "disciplina" ? `${scope.value} (todos)` : "Conhecimento geral";
  const busy = status === "transcrevendo" || status === "pensando";

  useEffect(() => {
    if (messages.length === 0) return;
    // Mostra a última fala e deixa o microfone à vista (acima da barra inferior do celular)
    controls.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  // Para tudo ao sair da página
  useEffect(
    () => () => {
      stopSpeaking();
      recorder.current?.cancel();
      listener.current?.cancel();
    },
    [],
  );

  /** Manda a conversa para o servidor e recebe a fala do tutor */
  async function askTutor(history: Message[]) {
    setStatus("pensando");
    setError(null);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          history: history.map((m) => ({ role: m.from === "tutor" ? "assistant" : "user", content: m.text })),
          materialId: scope.type === "material" ? scope.value : undefined,
          discipline: scope.type === "disciplina" ? scope.value : undefined,
          focus: focus ?? undefined,
        }),
      });
      const data = await res.json().catch(() => ({ error: "Sua sessão expirou. Entre de novo." }));
      if (!res.ok || data.error) throw new Error(data.error ?? "A IA não respondeu agora.");
      const reply: Message = { id: crypto.randomUUID(), from: "tutor", text: data.text, source: data.source, sourceName: data.sourceName };
      setMessages((m) => [...m, reply]);
      if (data.mistake) setMistakes((list) => (list.some((x) => x.topic === data.mistake) ? list : [{ id: crypto.randomUUID(), topic: data.mistake }, ...list].slice(0, 8)));
      if (!mutedRef.current && (naturalVoice || canSpeak())) {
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
    if (!clean) return;
    unlockAudio();
    if (!sessionStart.current) sessionStart.current = now();
    const next = [...messages, { id: crypto.randomUUID(), from: "student" as const, text: clean }];
    setMessages(next);
    askTutor(next);
  }

  async function onMic() {
    setError(null);
    unlockAudio();
    if (status === "falando") {
      stopSpeaking();
      setStatus("parado");
      return;
    }

    // ---- Modo "navegador ouve" (Gemini) ----
    if (browserStt) {
      if (status === "ouvindo") {
        const l = listener.current;
        listener.current = null;
        if (!l) return;
        const text = await l.stop();
        setLiveText("");
        if (!text) {
          setStatus("parado");
          setError("Não ouvi nada. Toque no microfone, fale sua resposta e toque de novo para enviar.");
          return;
        }
        sendStudent(text);
        return;
      }
      if (status !== "parado") return;
      if (!canBrowserListen()) {
        setError("Este navegador não reconhece voz. Use o Chrome (Android) ou o Safari (iPhone), ou responda por texto.");
        setTyping(true);
        return;
      }
      stopSpeaking();
      setLiveText("");
      try {
        listener.current = startBrowserListening(
          setLiveText,
          (msg) => {
            listener.current?.cancel();
            listener.current = null;
            setStatus("parado");
            setError(msg);
          },
          () => onMicRef.current(),
        );
        setStatus("ouvindo");
      } catch {
        setError("Não consegui usar o microfone. Responda por texto pelo ícone do teclado.");
      }
      return;
    }

    if (status === "ouvindo") {
      const rec = recorder.current;
      recorder.current = null;
      if (!rec) return;
      const { blob, seconds } = await rec.stop();
      setLevel(0);
      if (seconds < 0.8) {
        setStatus("parado");
        setError("Foi rapidinho! Toque, fale sua resposta e toque de novo para enviar.");
        return;
      }
      setStatus("transcrevendo");
      try {
        const form = new FormData();
        form.append("audio", blob, "fala");
        form.append("seconds", String(Math.ceil(seconds)));
        const res = await fetch("/api/transcrever", { method: "POST", body: form });
        const data = await res.json().catch(() => ({ error: "Sua sessão expirou. Entre de novo." }));
        if (!res.ok || data.error) throw new Error(data.error ?? "Não consegui entender.");
        sendStudent(data.text);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Não consegui entender.");
        setStatus("parado");
      }
      return;
    }
    if (status !== "parado") return;
    if (!canRecord()) {
      setError("Seu navegador não permite gravar áudio. Use a opção de texto (ícone do teclado).");
      setTyping(true);
      return;
    }
    try {
      stopSpeaking();
      const rec = await startRecording(() => onMicRef.current());
      recorder.current = rec;
      setStatus("ouvindo");
      const tick = () => {
        if (recorder.current !== rec) return;
        setLevel(rec.level());
        requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setError("Não consegui usar o microfone. Toque no cadeado da barra de endereço e permita o microfone, ou responda por texto.");
    }
  }
  // Referência para o "parar sozinho depois de 60 s"
  const onMicRef = useRef(onMic);
  useEffect(() => {
    onMicRef.current = onMic;
  });

  function resetConversation() {
    listener.current?.cancel();
    listener.current = null;
    setLiveText("");
    stopSpeaking();
    recorder.current?.cancel();
    recorder.current = null;
    setMessages([]);
    setStatus("parado");
    setError(null);
    sessionStart.current = null;
  }

  function finishSession() {
    const minutes = sessionStart.current ? Math.max(1, Math.round((now() - sessionStart.current) / 60000)) : 0;
    resetConversation();
    if (minutes > 0) {
      startTransition(async () => {
        const r = await logStudy(Math.min(minutes, 180), "tutor");
        setSavedNote(r?.ok ? `Sessão encerrada: +${minutes} min na sua meta do dia. 💜` : "Sessão encerrada.");
      });
    }
  }

  return (
    <div className="rise">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Tutor de Voz</h1>
          <p className="mt-1 text-muted">Converse como se fosse com uma colega que sabe tudo de Enfermagem.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMuted((v) => !v);
            stopSpeaking();
            if (status === "falando") setStatus("parado");
          }}
          aria-pressed={muted}
          className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-4 text-sm font-semibold hover:bg-surface-2"
        >
          {muted ? <VolumeX size={18} aria-hidden /> : <Volume2 size={18} aria-hidden />}
          {muted ? "Voz desligada" : "Voz ligada"}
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
            disabled={busy || status === "ouvindo"}
            onClick={() => {
              if (m.id === mode) return;
              setMode(m.id);
              resetConversation();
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
        <Card className="flex min-h-[460px] flex-col p-0">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-sm">
            <Paperclip size={16} className="shrink-0 text-primary-text" aria-hidden />
            <span className="text-muted">Estudando:</span>
            <span className="truncate font-semibold">{scopeLabel}</span>
            {messages.length > 0 && (
              <button type="button" onClick={finishSession} className="ml-auto shrink-0 rounded-xl px-2 py-1 text-sm font-semibold text-primary-text hover:bg-primary-soft">
                Encerrar
              </button>
            )}
          </div>

          <ol className="flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite" aria-label="Transcrição da conversa">
            {messages.length === 0 && (
              <li className="flex flex-col items-center gap-3 py-8 text-center">
                <LogoMark size={56} />
                <p className="max-w-xs text-muted">
                  Escolha o modo e o material, e toque em começar. Eu falo primeiro!
                </p>
                <button type="button" onClick={begin} disabled={busy} className={btn.primary}>
                  <Play size={18} aria-hidden /> Começar {currentMode.label.toLowerCase()}
                </button>
                {savedNote && <p className="text-sm font-medium text-teal-strong">{savedNote}</p>}
              </li>
            )}
            {messages.map((msg) => (
              <li key={msg.id} className={cx("rise flex gap-3", msg.from === "student" && "flex-row-reverse")}>
                {msg.from === "tutor" ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                    <LogoMark size={24} />
                  </span>
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink font-semibold text-pink-strong">{studentInitial}</span>
                )}
                <div className={cx("max-w-[85%]", msg.from === "student" && "text-right")}>
                  <p
                    className={cx(
                      "inline-block rounded-3xl px-4 py-3 text-left leading-relaxed",
                      msg.from === "tutor" ? "rounded-tl-md bg-surface-2" : "rounded-tr-md bg-primary text-on-primary",
                    )}
                  >
                    {msg.text}
                  </p>
                  {msg.from === "tutor" && msg.source && (
                    <div className="mt-1.5">
                      {msg.source === "material" ? (
                        <Pill tone="teal">
                          <BookOpenText size={13} aria-hidden /> Do seu material{msg.sourceName ? `: ${msg.sourceName}` : ""}
                        </Pill>
                      ) : (
                        <Pill tone="amber">
                          <Globe2 size={13} aria-hidden /> Conhecimento geral
                        </Pill>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
            {busy && (
              <li className="flex items-center gap-2 text-sm text-muted">
                <LoaderCircle size={16} className="animate-spin" aria-hidden /> {STATUS_TEXT[status]}
              </li>
            )}
          </ol>

          {error && (
            <div className="px-5 pb-3">
              <ErrorNote title="Ops!">{error}</ErrorNote>
            </div>
          )}

          {/* Microfone ou teclado */}
          <div ref={controls} className="scroll-mb-28 border-t border-line p-5 lg:scroll-mb-6">
            {typing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendStudent(draft);
                  setDraft("");
                }}
                className="flex gap-2"
              >
                <label htmlFor="msg" className="sr-only">
                  Escreva sua resposta
                </label>
                <input
                  id="msg"
                  value={draft}
                  maxLength={2000}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={messages.length ? "Escreva sua resposta…" : "Escreva para começar…"}
                  className="min-h-12 min-w-0 flex-1 rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary"
                />
                <button type="submit" disabled={busy || !draft.trim()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary disabled:opacity-50" aria-label="Enviar">
                  <Send size={20} />
                </button>
                <button type="button" onClick={() => setTyping(false)} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2" aria-label="Voltar para o microfone">
                  <Mic size={20} />
                </button>
              </form>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <LiveWave status={browserStt && status === "ouvindo" ? "falando" : status} level={level} />
                {browserStt && status === "ouvindo" && (
                  <p className="min-h-6 max-w-md text-center text-sm italic text-ink/80" aria-live="polite">
                    {liveText || "Pode falar…"}
                  </p>
                )}
                <div className="flex items-center gap-6">
                  <span className="w-12" />
                  <button
                    type="button"
                    onClick={onMic}
                    disabled={busy}
                    aria-label={status === "ouvindo" ? "Parar e enviar" : status === "falando" ? "Interromper o tutor" : "Falar com o tutor"}
                    className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#9b7cf0] to-[#e27fae] text-white shadow-soft transition active:scale-95 disabled:opacity-60"
                  >
                    {status === "ouvindo" && <span className="ripple absolute inset-0 rounded-full bg-[#e27fae]" aria-hidden />}
                    {busy ? (
                      <LoaderCircle size={32} className="relative animate-spin" />
                    ) : status === "ouvindo" || status === "falando" ? (
                      <Square size={28} className="relative" fill="currentColor" />
                    ) : (
                      <Mic size={34} className="relative" />
                    )}
                  </button>
                  <button type="button" onClick={() => setTyping(true)} className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted hover:text-ink" aria-label="Responder por texto">
                    <Keyboard size={22} />
                  </button>
                </div>
                <p className="text-center text-sm font-medium text-muted" aria-live="polite">
                  {STATUS_TEXT[status]}
                  {status === "ouvindo" && ` (até ${MAX_RECORD_SECONDS} s)`}
                </p>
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
                    resetConversation();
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
                  <select
                    value={scope.value}
                    onChange={(e) => {
                      setScope({ type: "material", value: e.target.value });
                      resetConversation();
                    }}
                    className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-3 outline-none focus:border-primary"
                  >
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
                  <select
                    value={scope.value}
                    onChange={(e) => {
                      setScope({ type: "disciplina", value: e.target.value });
                      resetConversation();
                    }}
                    className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-3 outline-none focus:border-primary"
                  >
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
