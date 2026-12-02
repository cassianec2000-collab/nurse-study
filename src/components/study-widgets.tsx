"use client";

/**
 * Peças interativas das abas Provas e Estágio:
 * questão de múltipla escolha, flashcard que vira, Pomodoro,
 * calculadora de gotejamento e checklist.
 */
import { useEffect, useState } from "react";
import { Check, Pause, Play, RotateCcw, X } from "lucide-react";
import { Card, Pill, btn, cx } from "./ui";
import { dripRate, doseVolume, formatClock } from "@/lib/study";
import { SAMPLE_FLASHCARDS, SAMPLE_QUESTION } from "@/lib/sample-data";
import { logStudy, type ActionState } from "@/lib/actions";
import { FormMessage } from "./form-bits";

/* ---------------- Questão ---------------- */
export function QuestionCard() {
  const q = SAMPLE_QUESTION;
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = chosen !== null;

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <Pill tone="primary">{q.discipline} · múltipla escolha</Pill>
        <span className="text-sm text-muted">Questão 1 de 20</span>
      </div>
      <p className="mt-3 text-lg font-medium leading-relaxed">{q.statement}</p>
      <ul className="mt-4 space-y-2" role="radiogroup" aria-label="Alternativas">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correct;
          const isChosen = i === chosen;
          return (
            <li key={opt}>
              <button
                type="button"
                role="radio"
                aria-checked={isChosen}
                disabled={answered}
                onClick={() => setChosen(i)}
                className={cx(
                  "flex min-h-13 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition",
                  !answered && "border-line hover:border-primary hover:bg-primary-soft/50",
                  answered && isCorrect && "border-teal-strong bg-teal",
                  answered && isChosen && !isCorrect && "border-pink-strong bg-pink",
                  answered && !isChosen && !isCorrect && "border-line opacity-60",
                )}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold">
                  {answered && isCorrect ? <Check size={16} /> : answered && isChosen ? <X size={16} /> : "ABCD"[i]}
                </span>
                {opt}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div className="rise mt-4 rounded-2xl bg-surface-2 p-4" aria-live="polite">
          <p className="font-semibold">{chosen === q.correct ? "Isso! Resposta certa." : "Quase! Vamos entender juntas:"}</p>
          <p className="mt-1 text-muted">{q.explanation}</p>
          <p className="mt-2 font-medium text-primary-text">{q.mnemonic}</p>
          {chosen !== q.correct && <p className="mt-2 text-sm text-muted">Guardei no seu banco de erros para revisar depois.</p>}
          <button type="button" onClick={() => setChosen(null)} className={btn.soft + " mt-3"}>
            Tentar de novo
          </button>
        </div>
      )}
    </Card>
  );
}

/* ---------------- Flashcard ---------------- */
export function FlashcardDeck() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = SAMPLE_FLASHCARDS[index];

  function next() {
    setFlipped(false);
    setIndex((i) => (i + 1) % SAMPLE_FLASHCARDS.length);
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="flip block h-52 w-full text-left"
        aria-label={flipped ? "Ver pergunta" : "Ver resposta"}
      >
        <div className={cx("flip-inner relative h-full w-full", flipped && "is-flipped")}>
          <div className="flip-face absolute inset-0 flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#7a5bd6] to-[#9b7cf0] p-6 text-white shadow-soft">
            <span className="text-sm font-medium text-white/80">Pergunta · toque para virar</span>
            <span className="font-display text-2xl font-semibold leading-snug">{card.front}</span>
            <span className="text-sm text-white/80">{index + 1} de {SAMPLE_FLASHCARDS.length}</span>
          </div>
          <div className="flip-face flip-back absolute inset-0 flex flex-col justify-between rounded-3xl border border-line bg-surface p-6 shadow-soft">
            <span className="text-sm font-medium text-muted">Resposta</span>
            <span className="text-lg font-medium leading-relaxed" aria-hidden={!flipped}>{card.back}</span>
            <span />
          </div>
        </div>
      </button>
      <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Como foi?">
        {[
          { t: "Errei", s: "volta hoje", c: "bg-pink text-pink-strong" },
          { t: "Difícil", s: "em 2 dias", c: "bg-amber text-amber-strong" },
          { t: "Fácil", s: "em 6 dias", c: "bg-teal text-teal-strong" },
        ].map((b) => (
          <button key={b.t} type="button" onClick={next} className={cx("min-h-14 rounded-2xl font-semibold transition active:scale-95", b.c)}>
            {b.t}
            <span className="block text-xs font-medium opacity-80">{b.s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Pomodoro ---------------- */
const FOCUS = 25 * 60;
const BREAK = 5 * 60;

export function Pomodoro() {
  const [seconds, setSeconds] = useState(FOCUS);
  const [running, setRunning] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [saved, setSaved] = useState<ActionState>(null);

  // Relógio: tira 1 segundo a cada segundo enquanto estiver rodando
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  // Quando chega a zero: se era foco, salva 25 min no progresso e começa a pausa
  useEffect(() => {
    if (seconds > 0) return;
    if (!onBreak) {
      logStudy(FOCUS / 60, "pomodoro").then(setSaved);
      try {
        navigator.vibrate?.(300);
      } catch {}
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- troca de fase do Pomodoro
    setOnBreak((b) => !b);
    setSeconds(onBreak ? FOCUS : BREAK);
  }, [seconds, onBreak]);

  const total = onBreak ? BREAK : FOCUS;
  const pct = ((total - seconds) / total) * 100;

  return (
    <Card className="text-center">
      <Pill tone={onBreak ? "teal" : "pink"}>{onBreak ? "Pausa · respire" : "Foco"}</Pill>
      <p className="mt-3 font-display text-6xl font-semibold tabular-nums" aria-live="off">
        {formatClock(seconds)}
      </p>
      <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-gradient-to-r from-[#9b7cf0] to-[#e27fae] transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-4 flex justify-center gap-2">
        <button type="button" onClick={() => setRunning((r) => !r)} className={btn.primary}>
          {running ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
          {running ? "Pausar" : "Começar"}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setOnBreak(false);
            setSeconds(FOCUS);
          }}
          className={btn.ghost}
          aria-label="Reiniciar"
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <p className="mt-3 text-xs text-muted">Cada ciclo de foco completo soma 25 min na sua meta do dia.</p>
      {saved && (
        <div className="mt-3 text-left">
          <FormMessage state={saved} />
        </div>
      )}
    </Card>
  );
}

/* ---------------- Calculadoras ---------------- */
function NumberField({ id, label, value, onChange, suffix }: { id: string; label: string; value: string; onChange: (v: string) => void; suffix: string }) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-sm font-medium text-muted">{label}</span>
      <span className="mt-1 flex items-center rounded-2xl border border-line bg-bg focus-within:border-primary">
        <input
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-12 w-full min-w-0 bg-transparent px-3 outline-none"
        />
        <span className="shrink-0 pr-3 text-sm text-muted">{suffix}</span>
      </span>
    </label>
  );
}

const num = (s: string) => Number(s.replace(",", "."));

export function DripCalculator() {
  const [vol, setVol] = useState("500");
  const [hours, setHours] = useState("8");
  const macro = dripRate(num(vol), num(hours), "macro");
  const micro = dripRate(num(vol), num(hours), "micro");
  return (
    <Card>
      <h3 className="font-semibold">Gotejamento de soro</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumberField id="vol" label="Volume" value={vol} onChange={setVol} suffix="mL" />
        <NumberField id="h" label="Tempo" value={hours} onChange={setHours} suffix="horas" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3" aria-live="polite">
        <div className="rounded-2xl bg-primary-soft p-3">
          <p className="text-sm text-primary-text">Macrogotas</p>
          <p className="font-display text-2xl font-semibold">{macro ?? "–"} <span className="text-sm font-normal">gts/min</span></p>
        </div>
        <div className="rounded-2xl bg-teal p-3">
          <p className="text-sm text-teal-strong">Microgotas</p>
          <p className="font-display text-2xl font-semibold">{micro ?? "–"} <span className="text-sm font-normal">mgts/min</span></p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">Fórmulas: macro = V ÷ (T × 3) · micro = V ÷ T. Sempre confira com a prescrição e o protocolo local.</p>
    </Card>
  );
}

export function DoseCalculator() {
  const [presc, setPresc] = useState("250");
  const [mg, setMg] = useState("500");
  const [ml, setMl] = useState("5");
  const result = doseVolume(num(presc), num(mg), num(ml));
  return (
    <Card>
      <h3 className="font-semibold">Regra de três da dose</h3>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <NumberField id="presc" label="Prescrito" value={presc} onChange={setPresc} suffix="mg" />
        <NumberField id="mg" label="Frasco tem" value={mg} onChange={setMg} suffix="mg" />
        <NumberField id="ml" label="em" value={ml} onChange={setMl} suffix="mL" />
      </div>
      <div className="mt-4 rounded-2xl bg-pink p-3" aria-live="polite">
        <p className="text-sm text-pink-strong">Aspirar</p>
        <p className="font-display text-2xl font-semibold">{result !== null ? result.toLocaleString("pt-BR") : "–"} mL</p>
      </div>
    </Card>
  );
}

/* ---------------- Checklist ---------------- */
export function Checklist({ items }: { items: string[] }) {
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const count = done.filter(Boolean).length;
  return (
    <div>
      <p className="mb-2 text-sm text-muted">
        {count} de {items.length} prontos
      </p>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={item}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-surface-2 px-4 py-2">
              <input
                type="checkbox"
                checked={done[i]}
                onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                className="h-5 w-5 shrink-0 accent-[var(--primary)]"
              />
              <span className={cx(done[i] && "text-muted line-through")}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
