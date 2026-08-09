import { useState } from "react";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { type RunluvEvent } from "@/data/events";
import { cn } from "@/lib/utils";

import { StepSummary } from "@/components/sections/eventos/registration/StepSummary";
import { DivisionStep } from "@/components/sections/eventos/registration/DivisionStep";
import { CategoryStep } from "@/components/sections/eventos/registration/CategoryStep";
import { PassesAndPricingStep } from "@/components/sections/eventos/registration/PassesAndPricingStep";
import {
  DIVISION_CATEGORIES,
  STEP_LABELS,
  panel,
} from "@/components/sections/eventos/registration/shared";
import { ACCENT, ACCENT_INK, EASE } from "@/lib/theme";

interface EventRegistrationSectionProps {
  event: RunluvEvent;
  selectedDivision: string | null;
  selectedCategory: string | null;
  quantity: number;
  onSelectDivision: (division: string) => void;
  onSelectCategory: (category: string) => void;
  onChangeQuantity: (quantity: number) => void;
}

export function EventRegistrationSection({
  event,
  selectedDivision,
  selectedCategory,
  quantity,
  onSelectDivision,
  onSelectCategory,
  onChangeQuantity,
}: EventRegistrationSectionProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  // Which step the runner is actively editing (overrides the natural flow).
  const [editing, setEditing] = useState<1 | 2 | 3 | null>(null);
  const derived: 1 | 2 | 3 = selectedCategory ? 3 : selectedDivision ? 2 : 1;
  const active = editing ?? derived;

  const availableCategories = selectedDivision ? (DIVISION_CATEGORIES[selectedDivision] ?? []) : [];

  return (
    <section id="registro" aria-labelledby="reg-heading" className="scroll-mt-28">
      {/* Header + step tracker */}
      <div className="mb-8">
        <p
          className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em]"
          style={{ color: ACCENT_INK }}
        >
          Inscripción
        </p>
        <h2
          id="reg-heading"
          className="text-4xl leading-none tracking-wider text-white uppercase"
          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
        >
          Inscríbete ahora
        </h2>

        <div className="mt-5 flex items-center gap-2">
          {STEP_LABELS.map((label, i) => {
            const stepNo = i + 1;
            const done = derived > stepNo;
            const isActive = active === stepNo;
            return (
              <div key={label} className="flex flex-1 items-center gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center border text-xs font-bold tabular-nums transition-colors duration-(--motion-duration-ui)",
                      done || isActive
                        ? "border-rl-accent-ink text-black"
                        : "border-white/20 text-white/60",
                    )}
                    style={{ background: done || isActive ? ACCENT : "transparent" }}
                  >
                    {done ? <Check size={14} strokeWidth={3} /> : stepNo}
                  </div>
                  <span
                    className={cn(
                      // sr-only en vez de hidden: en móvil el lector de pantalla oía
                      // "1 2 3" sin saber qué era cada paso.
                      "sr-only text-[10px] font-bold uppercase tracking-widest transition-colors duration-(--motion-duration-ui) sm:not-sr-only sm:inline",
                      done || isActive ? "text-white" : "text-white/60",
                    )}
                  >
                    {label}
                  </span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                  <div className="relative h-px flex-1 bg-white/10">
                    <m.div
                      className="absolute inset-y-0 left-0 w-full"
                      style={{ background: ACCENT_INK, transformOrigin: "left" }}
                      initial={false}
                      animate={{ scaleX: derived > stepNo ? 1 : 0 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: EASE }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Progressive steps */}
      <div className="flex flex-col gap-3">
        {/* ── STEP 1 — DIVISIÓN ── */}
        <AnimatePresence mode="wait" initial={false}>
          {active === 1 ? (
            <m.div {...panel} key="s1-open">
              <DivisionStep
                categories={event.categories}
                selectedDivision={selectedDivision}
                shouldReduceMotion={shouldReduceMotion}
                onSelect={(cat) => {
                  onSelectDivision(cat);
                  setEditing(null);
                }}
              />
            </m.div>
          ) : (
            selectedDivision && (
              <StepSummary
                key="s1-sum"
                label="División"
                value={selectedDivision}
                onEdit={() => setEditing(1)}
              />
            )
          )}
        </AnimatePresence>

        {/* ── STEP 2 — CATEGORÍA ── */}
        {selectedDivision && (
          <AnimatePresence mode="wait" initial={false}>
            {active === 2 ? (
              <m.div {...panel} key="s2-open">
                {availableCategories.length > 0 ? (
                  <CategoryStep
                    categories={availableCategories}
                    selectedCategory={selectedCategory}
                    shouldReduceMotion={shouldReduceMotion}
                    onSelect={(cat) => {
                      onSelectCategory(cat);
                      setEditing(null);
                    }}
                  />
                ) : (
                  /* DIVISION_CATEGORIES está escrito a mano: cuando el admin da de alta una
                     división nueva en el evento, el paso 2 se quedaba en blanco y sin salida.
                     Aquí se dice qué pasó y se devuelve el control al paso anterior. */
                  <div className="border border-white/15 bg-white/[0.03] p-6">
                    <p className="text-sm font-bold text-white">
                      Todavía no hay categorías para {selectedDivision}.
                    </p>
                    <p className="mt-2 text-sm text-white/60">
                      Estamos terminando de configurar esta división. Elige otra para continuar con
                      tu inscripción ahora.
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditing(1)}
                      className="mt-4 inline-flex h-11 cursor-pointer items-center px-5 text-xs font-bold uppercase tracking-widest text-white transition-colors duration-150 border border-white/25 hover:border-white/50 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.96]"
                    >
                      Elegir otra división
                    </button>
                  </div>
                )}
              </m.div>
            ) : (
              selectedCategory && (
                <StepSummary
                  key="s2-sum"
                  label="Categoría"
                  value={selectedCategory}
                  onEdit={() => setEditing(2)}
                />
              )
            )}
          </AnimatePresence>
        )}

        {/* ── STEP 3 — PASES + PRECIOS ── */}
        <AnimatePresence initial={false}>
          {selectedCategory && active === 3 && (
            <m.div {...panel} key="s3-open" className="flex flex-col gap-6 pt-2">
              <PassesAndPricingStep
                event={event}
                quantity={quantity}
                shouldReduceMotion={shouldReduceMotion}
                onChangeQuantity={onChangeQuantity}
              />
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
