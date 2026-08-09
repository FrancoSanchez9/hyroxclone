import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { ACCENT_INK } from "@/lib/theme";

/**
 * Acordeón de preguntas frecuentes.
 *
 * La apertura anima `grid-template-rows: 0fr → 1fr` en CSS puro. Antes animaba
 * `height: 0 → "auto"` con framer-motion: eran los únicos dos casos de animación de
 * una propiedad de layout en toda la base y cada cuadro propagaba un reflow a todo
 * lo que quedara debajo del acordeón. La sensación de la apertura es la misma —
 * misma duración y misma curva de salida— pero el navegador ya no relayoutea la
 * página entera sesenta veces por segundo.
 */
export function FaqItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div
      className={cn(
        "border-b border-white/10 last:border-0 transition-colors duration-200",
        open && "bg-white/3",
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-5 px-2 py-6 text-left active:scale-[0.99] transition-transform"
      >
        <span
          className="w-10 shrink-0 tabular-nums text-3xl leading-none transition-colors duration-200"
          style={{
            fontFamily: "'Bebas Neue', sans-serif",
            color: open ? ACCENT_INK : "color-mix(in srgb, var(--color-white) 25%, transparent)",
          }}
          aria-hidden="true"
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <span
          className="flex-1 text-xl leading-tight uppercase tracking-wide text-white md:text-2xl"
          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
        >
          {q}
        </span>
        <span
          className={cn("shrink-0 transition-transform duration-200", open && "rotate-45")}
          style={{
            color: open ? ACCENT_INK : "color-mix(in srgb, var(--color-white) 40%, transparent)",
          }}
          aria-hidden="true"
        >
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 2v12M2 8h12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </button>
      <div
        id={panelId}
        // La respuesta vive siempre en el DOM (así se indexa y se puede buscar en la
        // página); cerrada, la fila de la retícula mide 0fr y el hijo la recorta.
        className="grid transition-[grid-template-rows,opacity] duration-[280ms] ease-out-strong"
        style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
      >
        <div className="overflow-hidden">
          <p className="max-w-2xl pb-6 pl-18 pr-2 text-sm leading-relaxed text-white/70">{a}</p>
        </div>
      </div>
    </div>
  );
}
