"use client";

/**
 * Tela do Tutor de Voz (versão de demonstração visual).
 * Na Etapa 4, o botão do microfone passa a gravar de verdade e a IA responde.
 * Por enquanto ele só alterna os estados: parado → ouvindo → tutor falando.
 */
import { useState } from "react";
import { BookOpenText, Globe2, Keyboard, Mic, Paperclip, Send, Square, Volume2, VolumeX } from "lucide-react";
import { Card, Disclaimer, Pill, cx } from "@/components/ui";
import { VoiceWave } from "@/components/voice-wave";
import { LogoMark } from "@/components/logo";
import { SAMPLE_CHAT, TUTOR_MODES, type ChatMessage } from "@/lib/sample-data";

type VoiceState = "parado" | "ouvindo" | "falando";

const STATE_TEXT: Record<VoiceState, string> = {
  parado: "Toque no microfone para falar",
  ouvindo: "Estou ouvindo… toque de novo quando terminar",
  falando: "Tutor respondendo…",
};

export function TutorClient() {
  const [mode, setMode] = useState<string>("simulado");
  const [state, setState] = useState<VoiceState>("parado");
  const [muted, setMuted] = useState(false);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(SAMPLE_CHAT);
  const [scope, setScope] = useState<"material" | "disciplina">("material");

  function onMic() {
    if (state === "parado") setState("ouvindo");
    else if (state === "ouvindo") {
      setState("falando");
      // Demonstração: depois de 3 segundos o tutor "termina de falar"
      setTimeout(() => setState("parado"), 3000);
    } else setState("parado");
  }

  function sendText(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setMessages((m) => [
      ...m,
      { id: crypto.randomUUID(), from: "student", text: draft.trim() },
      {
        id: crypto.randomUUID(),
        from: "tutor",
        text: "Ótima pergunta! (Exemplo) Na Etapa 4 eu vou responder de verdade, com base nos seus materiais e nos protocolos oficiais.",
        source: { type: "geral" },
      },
    ]);
    setDraft("");
  }

  const currentMode = TUTOR_MODES.find((m) => m.id === mode)!;

  return (
    <div className="rise">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Tutor de Voz</h1>
          <p className="mt-1 text-muted">Converse como se fosse com uma colega que sabe tudo de Enfermagem.</p>
        </div>
        <button
          type="button"
          onClick={() => setMuted((v) => !v)}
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
            onClick={() => setMode(m.id)}
            className={cx(
              "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition",
              mode === m.id ? "border-primary bg-primary text-on-primary shadow-soft" : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">{currentMode.hint}</p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* Conversa */}
        <Card className="flex min-h-[420px] flex-col p-0">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-sm">
            <Paperclip size={16} className="text-primary-text" aria-hidden />
            <span className="text-muted">Estudando:</span>
            <span className="font-semibold">Aula 3 – Antibióticos</span>
          </div>
          <ol className="flex-1 space-y-4 p-5" aria-live="polite" aria-label="Transcrição da conversa">
            {messages.map((msg) => (
              <li key={msg.id} className={cx("flex gap-3", msg.from === "student" && "flex-row-reverse")}>
                {msg.from === "tutor" ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                    <LogoMark size={24} />
                  </span>
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink font-semibold text-pink-strong">A</span>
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
                  {msg.source && (
                    <div className="mt-1.5">
                      {msg.source.type === "material" ? (
                        <Pill tone="teal">
                          <BookOpenText size={13} aria-hidden /> Do seu material: {msg.source.name}
                        </Pill>
                      ) : (
                        <Pill tone="amber">
                          <Globe2 size={13} aria-hidden /> Conhecimento geral (MS/COFEN)
                        </Pill>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {/* Microfone ou teclado */}
          <div className="border-t border-line p-5">
            {typing ? (
              <form onSubmit={sendText} className="flex gap-2">
                <label htmlFor="msg" className="sr-only">
                  Escreva sua resposta
                </label>
                <input
                  id="msg"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Escreva sua resposta…"
                  className="min-h-12 flex-1 rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary"
                />
                <button type="submit" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-on-primary" aria-label="Enviar">
                  <Send size={20} />
                </button>
                <button type="button" onClick={() => setTyping(false)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2" aria-label="Voltar para o microfone">
                  <Mic size={20} />
                </button>
              </form>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <VoiceWave active={state !== "parado"} />
                <div className="flex items-center gap-6">
                  <span className="w-12" />
                  <button
                    type="button"
                    onClick={onMic}
                    aria-label={state === "ouvindo" ? "Parar de gravar" : "Falar com o tutor"}
                    className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#9b7cf0] to-[#e27fae] text-white shadow-soft transition active:scale-95"
                  >
                    {state === "ouvindo" && <span className="ripple absolute inset-0 rounded-full bg-[#e27fae]" aria-hidden />}
                    {state === "ouvindo" ? <Square size={28} className="relative" fill="currentColor" /> : <Mic size={34} className="relative" />}
                  </button>
                  <button type="button" onClick={() => setTyping(true)} className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted hover:text-ink" aria-label="Responder por texto">
                    <Keyboard size={22} />
                  </button>
                </div>
                <p className="text-sm font-medium text-muted" aria-live="polite">
                  {STATE_TEXT[state]}
                </p>
              </div>
            )}
          </div>
        </Card>

        {/* Lateral: fonte do estudo + erros para retomar */}
        <div className="space-y-4">
          <Card>
            <h2 className="font-semibold">O que o tutor usa</h2>
            <div className="mt-3 grid gap-2" role="radiogroup" aria-label="Fonte do estudo">
              {[
                { id: "material", t: "Só este material", d: "Aula 3 – Antibióticos" },
                { id: "disciplina", t: "Misturar a disciplina", d: "Todos os 12 materiais de Farmacologia" },
              ].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={scope === o.id}
                  onClick={() => setScope(o.id as "material" | "disciplina")}
                  className={cx(
                    "rounded-2xl border p-3 text-left transition",
                    scope === o.id ? "border-primary bg-primary-soft" : "border-line hover:bg-surface-2",
                  )}
                >
                  <span className="block font-semibold">{o.t}</span>
                  <span className="block text-sm text-muted">{o.d}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="font-semibold">Erros para retomar</h2>
            <p className="text-sm text-muted">O tutor volta nesses pontos nas próximas conversas.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {["Gentamicina: nefro e ototoxicidade", "Glasgow: resposta motora", "Gotejamento: fórmula de macrogotas"].map((e) => (
                <li key={e} className="flex items-center gap-2 rounded-xl bg-pink/60 px-3 py-2">
                  <span className="h-2 w-2 rounded-full bg-pink-strong" aria-hidden /> {e}
                </li>
              ))}
            </ul>
          </Card>
          <Disclaimer />
        </div>
      </div>
    </div>
  );
}
