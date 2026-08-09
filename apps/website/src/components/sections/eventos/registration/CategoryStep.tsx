import { m } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE } from "@/lib/theme";
import { CATEGORY_HINTS } from "@/components/sections/eventos/registration/shared";

export function CategoryStep({
  categories,
  selectedCategory,
  shouldReduceMotion,
  onSelect,
}: {
  categories: string[];
  selectedCategory: string | null;
  shouldReduceMotion: boolean;
  onSelect: (category: string) => void;
}) {
  return (
    <div>
      <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-white/60">
        Paso 2 — Elige tu categoría
      </p>
      <div className="flex flex-wrap gap-2">
        {categories.map((cat, i) => {
          const selected = selectedCategory === cat;
          const hint = CATEGORY_HINTS[cat];
          return (
            <m.button
              key={cat}
              type="button"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                delay: shouldReduceMotion ? 0 : i * 0.03,
                duration: 0.18,
                ease: EASE,
              }}
              whileHover={shouldReduceMotion ? undefined : { y: -2 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              onClick={() => onSelect(cat)}
              aria-pressed={selected}
              className={cn(
                "flex cursor-pointer flex-col items-start gap-0.5 border px-5 py-2.5 text-left transition-colors duration-150",
                selected
                  ? "border-rl-accent-ink bg-rl-accent text-black"
                  : "border-white/15 text-white/60 hover:border-white/40 hover:text-white",
              )}
            >
              <span className="text-sm font-semibold uppercase tracking-wide">{cat}</span>
              {/* El hint sale del reglamento publicado; una categoría sin respaldo
                  documental se queda sin línea antes que inventarle una regla. */}
              {hint && (
                <span
                  className={cn(
                    "text-xs font-normal normal-case tracking-normal",
                    selected ? "text-black/70" : "text-white/60",
                  )}
                >
                  {hint}
                </span>
              )}
            </m.button>
          );
        })}
      </div>
    </div>
  );
}
