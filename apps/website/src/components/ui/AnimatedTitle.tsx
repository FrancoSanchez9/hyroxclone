import { useRef } from "react";
import { cn } from "@/lib/utils";

import { useInViewOnce } from "@/lib/useInViewOnce";
import { ACCENT_INK } from "@/lib/theme";

interface AnimatedTitleProps {
  text: string;
  className?: string;
  /** Words rendered in the accent color (matched exactly, e.g. "RUNLUV®") */
  accent?: string[];
  /**
   * Nivel semántico del encabezado. Por defecto `h2` — el uso original, un
   * título de sección. Las páginas que usan este componente como su título
   * principal deben pasar `as="h1"`: sin él la ruta se queda sin h1.
   */
  as?: "h1" | "h2" | "h3";
}

/**
 * Section heading with a per-word mask reveal on scroll into view.
 * The observer lives on the heading — the masked words are clipped at their
 * initial position, so observing them directly never fires.
 */
export function AnimatedTitle({ text, className, accent = [], as = "h2" }: AnimatedTitleProps) {
  const words = text.split(" ");
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInViewOnce(ref, "0px 0px -60px");
  const Heading = as;

  return (
    <Heading
      ref={ref}
      aria-label={text}
      className={cn("uppercase leading-none tracking-wide", className)}
      style={{ fontFamily: "'Bebas Neue', sans-serif" }}
    >
      {words.map((w, i) => (
        <span
          key={`${w}-${i}`}
          aria-hidden="true"
          className="inline-block overflow-hidden pb-[0.06em] -mb-[0.06em] align-bottom"
        >
          <span
            className={cn(
              "inline-block transition-transform duration-260 ease-out-strong",
              inView ? "translate-y-0" : "translate-y-[110%]",
            )}
            style={{
              transitionDelay: `${i * 35}ms`,
              ...(accent.includes(w) ? { color: ACCENT_INK } : {}),
            }}
          >
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Heading>
  );
}
