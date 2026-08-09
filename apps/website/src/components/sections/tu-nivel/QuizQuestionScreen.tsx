import { m, type Variants } from "framer-motion";
import { ChevronLeft, Undo2 } from "lucide-react";
import { EASE } from "@/lib/animation";

import { QuizOption } from "./QuizOption";
import type { LetterOption } from "@/lib/quiz-scoring";
import type { BrujulaQuestion, NivelQuestion } from "./QuizSection";
import { ACCENT_INK } from "@/lib/theme";

export function QuizQuestionScreen({
  step,
  totalQuestions,
  isBrujula,
  brujulaQuestion,
  nivelQuestion,
  selectedBrujulaLetter,
  selectedNivelScore,
  shouldReduceMotion,
  slideVariants,
  onSelectBrujula,
  onSelectNivel,
  onBack,
  advancePending,
  onCancelAdvance,
}: {
  step: number;
  totalQuestions: number;
  isBrujula: boolean;
  brujulaQuestion: BrujulaQuestion;
  nivelQuestion: NivelQuestion;
  selectedBrujulaLetter: LetterOption | null;
  selectedNivelScore: number | null;
  shouldReduceMotion: boolean;
  slideVariants: Variants;
  onSelectBrujula: (letter: LetterOption) => void;
  onSelectNivel: (score: number) => void;
  onBack: () => void;
  /** Hay un auto-avance en cola: la pantalla está por cambiar sola. */
  advancePending: boolean;
  /** Cancela ese auto-avance para poder cambiar la respuesta. */
  onCancelAdvance: () => void;
}) {
  const headingId = `quiz-question-${step}`;
  const questionText = isBrujula ? brujulaQuestion.text : nivelQuestion.text;

  return (
    <m.div
      key={`question-${step}`}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
    >
      {/* Progress */}
      <div className="mb-12">
        <div className="mb-4 flex items-center justify-between">
          <span
            className="border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.2em]"
            style={{
              borderColor: "rgb(var(--color-rl-accent-rgb) / 0.4)",
              color: ACCENT_INK,
            }}
          >
            {isBrujula ? "01 — Tu motor" : "02 — Tu nivel"}
          </span>
          <span
            className="tabular-nums text-2xl leading-none uppercase text-white/70"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            KM {step + 1} <span className="text-white/60">/ {totalQuestions}</span>
          </span>
        </div>
        <div
          className="h-1.5 w-full bg-white/10"
          role="progressbar"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={totalQuestions}
          aria-valuetext={`Pregunta ${step + 1} de ${totalQuestions}`}
          aria-label="Avance del quiz"
        >
          <m.div
            className="h-full w-full"
            style={{ background: ACCENT_INK, transformOrigin: "left" }}
            initial={false}
            animate={{ scaleX: (step + 1) / totalQuestions }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: EASE }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="mb-10 flex items-start gap-6">
        <span
          className="shrink-0 tabular-nums text-[5.5rem] leading-[0.8] sm:text-[7rem]"
          style={{
            fontFamily: "'Bebas Neue', sans-serif",
            color: "transparent",
            WebkitTextStroke: "2px rgb(var(--color-rl-accent-rgb) / 0.5)",
          }}
          aria-hidden="true"
        >
          {String(step + 1).padStart(2, "0")}
        </span>
        <h2
          id={headingId}
          className="text-balance pt-1 text-4xl leading-[0.95] tracking-wide text-white uppercase sm:text-5xl md:text-6xl"
          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
        >
          {questionText}
        </h2>
      </div>

      {/* Options — selecting auto-advances */}
      <div role="radiogroup" aria-labelledby={headingId} className="space-y-3">
        {isBrujula
          ? brujulaQuestion.options.map((opt) => (
              <QuizOption
                key={opt.letter}
                id={opt.letter}
                letter={opt.letter}
                label={opt.label}
                selected={selectedBrujulaLetter === opt.letter}
                onSelect={onSelectBrujula}
              />
            ))
          : nivelQuestion.options.map((opt) => (
              <QuizOption
                key={opt.letter}
                id={String(opt.score)}
                letter={opt.letter}
                label={opt.label}
                selected={selectedNivelScore === opt.score}
                onSelect={(s) => onSelectNivel(Number(s))}
              />
            ))}
      </div>

      {/* Back + ventana para deshacer el auto-avance */}
      <div className="mt-8 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <div className="flex min-h-11 items-center">
          {step > 0 && (
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-11 items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:text-white active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Anterior
            </button>
          )}
        </div>
        {/* El avance automático es cómodo pero no puede ser irreversible: mientras
            está en cola se puede frenar y cambiar la respuesta sin retroceder. */}
        {advancePending && (
          <button
            type="button"
            onClick={onCancelAdvance}
            className="flex min-h-11 items-center gap-1.5 border border-white/25 px-4 text-xs font-bold uppercase tracking-widest text-white/80 transition-colors duration-150 hover:border-white/60 hover:text-white active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Esperar, quiero cambiarla
          </button>
        )}
      </div>
    </m.div>
  );
}
