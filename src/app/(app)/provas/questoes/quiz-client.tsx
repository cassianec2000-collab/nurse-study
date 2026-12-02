"use client";
/**
 * QUESTÕES ESTILO PROVA geradas pela IA.
 * Múltipla escolha, caso clínico e cálculo: escolha e veja a explicação.
 * Discursiva: escreva e a IA corrige com nota e comentário.
 * Cada resposta vai para o seu progresso; as erradas vão para o banco de erros.
 */
import { useState, useTransition } from "react";
import { Calculator, Check, ClipboardList, LoaderCircle, PenLine, RotateCcw, Sparkles, Stethoscope, X } from "lucide-react";
import { Card, ErrorNote, Pill, btn, cx } from "@/components/ui";
import { SourcePicker, sourceBody, useGenerate, type MaterialOption, type Source } from "@/components/study/ai-tools";
import { saveAttempt } from "@/lib/actions";

type Choice = { tipo: "multipla" | "caso" | "calculo"; enunciado: string; alternativas: string[]; correta: number; explicacao: string; mnemonico?: string };
type Open = { tipo: "discursiva"; enunciado: string; resposta_esperada: string; explicacao: string };
type Q = Choice | Open;
type Grade = { nota: number; correta: boolean; comentario: string };

const TYPES = [
  { id: "multipla", label: "Múltipla escolha", icon: ClipboardList },
  { id: "caso", label: "Caso clínico", icon: Stethoscope },
  { id: "calculo", label: "Cálculo de dosagem", icon: Calculator },
  { id: "discursiva", label: "Discursiva", icon: PenLine },
] as const;

export function QuizClient({ materials, disciplines, initialType }: { materials: MaterialOption[]; disciplines: string[]; initialType: string }) {
  const [tipo, setTipo] = useState<string>(TYPES.some((t) => t.id === initialType) ? initialType : "multipla");
  const [source, setSource] = useState<Source>({ type: "disciplina", value: disciplines[0] ?? "" });
  const [questions, setQuestions] = useState<Q[]>([]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [written, setWritten] = useState("");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const gen = useGenerate<Q[]>();
  const grader = useGenerate<Grade>();
  const [, start] = useTransition();

  const q = questions[index];
  const discipline = source.type === "material" ? (materials.find((m) => m.id === source.value)?.discipline ?? "") : source.type === "disciplina" ? source.value : "";
  const finished = questions.length > 0 && index >= questions.length;

  async function generate() {
    const result = await gen.run({ kind: "questoes", tipo, ...sourceBody(source, materials) });
    if (result) {
      setQuestions(result);
      setIndex(0);
      setChosen(null);
      setGrade(null);
      setWritten("");
      setScore({ right: 0, done: 0 });
    }
  }

  function record(correct: boolean, answer: string) {
    setScore((s) => ({ right: s.right + (correct ? 1 : 0), done: s.done + 1 }));
    start(async () => void (await saveAttempt({ discipline, kind: q.tipo, question: q, answer, correct })));
  }

  function choose(i: number) {
    if (chosen !== null || q.tipo === "discursiva") return;
    setChosen(i);
    record(i === q.correta, q.alternativas[i]);
  }

  async function submitWritten() {
    if (q.tipo !== "discursiva" || written.trim().length < 5) return;
    const g = await grader.run({ kind: "corrigir", question: q.enunciado, expected: q.resposta_esperada, answer: written });
    if (g) {
      setGrade(g);
      record(g.correta, written);
    }
  }

  function next() {
    setIndex((i) => i + 1);
    setChosen(null);
    setGrade(null);
    setWritten("");
  }

  const answered = chosen !== null || grade !== null;

  return (
    <div className="space-y-5">
      <Card>
        <div role="radiogroup" aria-label="Tipo de questão" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={tipo === t.id}
              onClick={() => setTipo(t.id)}
              className={cx(
                "flex min-h-14 items-center gap-2 rounded-2xl border px-3 text-left text-sm font-semibold transition",
                tipo === t.id ? "border-primary bg-primary-soft text-primary-text" : "border-line hover:bg-surface-2",
              )}
            >
              <t.icon size={20} aria-hidden /> {t.label}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <SourcePicker value={source} onChange={setSource} materials={materials} disciplines={disciplines} />
        </div>
        <button type="button" onClick={generate} disabled={gen.loading} className={cx(btn.primary, "mt-4 w-full sm:w-auto")}>
          {gen.loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Sparkles size={18} aria-hidden />}
          {gen.loading ? "Criando questões… (uns 10 segundos)" : questions.length ? "Gerar novas questões" : "Gerar questões"}
        </button>
        {gen.error && (
          <div className="mt-3">
            <ErrorNote title="Ops!">{gen.error}</ErrorNote>
          </div>
        )}
      </Card>

      {q && (
        <Card className="rise" key={index}>
          <div className="flex items-center justify-between gap-2">
            <Pill tone="primary">{TYPES.find((t) => t.id === q.tipo)?.label}</Pill>
            <span className="text-sm text-muted">
              Questão {index + 1} de {questions.length}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-line text-lg font-medium leading-relaxed">{q.enunciado}</p>

          {q.tipo !== "discursiva" ? (
            <ul className="mt-4 space-y-2" role="radiogroup" aria-label="Alternativas">
              {q.alternativas.map((opt, i) => {
                const isCorrect = i === q.correta;
                const isChosen = i === chosen;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={isChosen}
                      disabled={answered}
                      onClick={() => choose(i)}
                      className={cx(
                        "flex min-h-13 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition",
                        !answered && "border-line hover:border-primary hover:bg-primary-soft/50",
                        answered && isCorrect && "border-teal-strong bg-teal",
                        answered && isChosen && !isCorrect && "border-pink-strong bg-pink",
                        answered && !isChosen && !isCorrect && "border-line opacity-60",
                      )}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold">
                        {answered && isCorrect ? <Check size={16} /> : answered && isChosen ? <X size={16} /> : "ABCDE"[i]}
                      </span>
                      {opt}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4 space-y-3">
              <label htmlFor="resposta" className="sr-only">
                Sua resposta
              </label>
              <textarea
                id="resposta"
                rows={5}
                value={written}
                disabled={answered}
                maxLength={4000}
                onChange={(e) => setWritten(e.target.value)}
                placeholder="Escreva sua resposta como faria na prova…"
                className="w-full rounded-2xl border border-line bg-bg p-4 outline-none focus:border-primary"
              />
              {!answered && (
                <button type="button" onClick={submitWritten} disabled={grader.loading || written.trim().length < 5} className={btn.primary}>
                  {grader.loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Check size={18} aria-hidden />}
                  {grader.loading ? "Corrigindo…" : "Corrigir minha resposta"}
                </button>
              )}
              {grader.error && <ErrorNote title="Ops!">{grader.error}</ErrorNote>}
            </div>
          )}

          {answered && (
            <div className="rise mt-4 space-y-2 rounded-2xl bg-surface-2 p-4" aria-live="polite">
              {grade ? (
                <p className="font-semibold">
                  Nota {grade.nota}/10 · {grade.correta ? "Muito bem! 🎉" : "Vamos reforçar esse ponto."}
                </p>
              ) : (
                <p className="font-semibold">{q.tipo !== "discursiva" && chosen === q.correta ? "Isso! Resposta certa. 🎉" : "Quase! Vamos entender juntas:"}</p>
              )}
              {grade && <p>{grade.comentario}</p>}
              {q.tipo === "discursiva" && (
                <p className="text-sm">
                  <strong>Resposta esperada:</strong> {q.resposta_esperada}
                </p>
              )}
              {q.explicacao && <p className="whitespace-pre-line text-muted">{q.explicacao}</p>}
              {q.tipo !== "discursiva" && q.mnemonico && <p className="font-medium text-primary-text">{q.mnemonico}</p>}
              {((grade && !grade.correta) || (q.tipo !== "discursiva" && chosen !== null && chosen !== q.correta)) && (
                <p className="text-sm text-muted">Guardei no seu banco de erros para revisar depois.</p>
              )}
              <button type="button" onClick={next} className={cx(btn.primary, "mt-2")}>
                {index + 1 < questions.length ? "Próxima questão" : "Ver resultado"}
              </button>
            </div>
          )}
        </Card>
      )}

      {finished && (
        <Card className="rise text-center">
          <p className="font-display text-5xl font-semibold">
            {score.right}/{score.done}
          </p>
          <p className="mt-2 text-muted">
            {score.done && score.right / score.done >= 0.7 ? "Arrasou! Você está pronta. 💜" : "Cada erro é um ponto a menos para errar na prova. Revise o banco de erros!"}
          </p>
          <button type="button" onClick={generate} className={cx(btn.primary, "mt-4")}>
            <RotateCcw size={18} aria-hidden /> Mais questões
          </button>
        </Card>
      )}
    </div>
  );
}
