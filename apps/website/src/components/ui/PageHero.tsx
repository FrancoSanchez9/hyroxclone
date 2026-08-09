import type { ReactNode } from "react";
import { AuroraBackground } from "@/components/ui/AuroraBackground";
import { cn } from "@/lib/utils";

interface PageHeroProps {
  title: string;
  subtitle?: string;
  badge?: string;
  inverted?: boolean;
  children?: ReactNode;
}

function highlightRunluv(title: string) {
  const parts = title.split(/(RUNLUV)/i);
  if (parts.length === 1) return title;
  // La clave es el índice y no el texto: un título con dos "RUNLUV" (o con un
  // "runluv" y un "RUNLUV") generaba dos claves idénticas y React descartaba
  // el segundo fragmento.
  return parts.map((part, index) =>
    /^RUNLUV$/i.test(part) ? (
      <span
        key={index}
        style={{
          background: "var(--color-rl-text-primary)",
          color: "var(--color-rl-surface-canvas)",
          padding: "0 10px",
          display: "inline-block",
        }}
      >
        {part.toUpperCase()}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * Shared page hero. The entrance is driven by CSS keyframes (`.hero-rise`) rather
 * than a Framer `initial/animate`, so the title ships visible in the SSR HTML and
 * animates at first paint — otherwise the content stays at `opacity: 0` until
 * hydration runs the JS animation, which reads as a broken/undesigned hero.
 */
export function PageHero({ title, subtitle, badge, inverted = false, children }: PageHeroProps) {
  // `inverted` fijaba #ffffff y #000000 a mano. Eso pintaba el fondo pero no
  // abría scope de tokens: cualquier hijo con `text-rl-text-primary` seguía
  // resolviendo a blanco y desaparecía sobre el papel. `.stay-light` redeclara
  // los quince tokens dentro del hero, así que el mismo marcado sirve para las
  // dos variantes y los hijos heredan una superficie coherente.
  const surface = inverted ? "var(--color-rl-surface-raised)" : "var(--color-rl-surface-subtle)";
  const hairline = "color-mix(in srgb, var(--color-white) 1.5%, transparent)";
  const bg = `repeating-linear-gradient(-45deg, transparent, transparent 40px, ${hairline} 40px, ${hairline} 41px), ${surface}`;

  return (
    <section
      style={{ background: bg }}
      className={cn("relative w-full pt-32 pb-16 overflow-hidden", inverted && "stay-light")}
    >
      {/* Aurora atmosphere — dark heroes only; the inverted (white) variant keeps its clean field */}
      {!inverted && <AuroraBackground intensity="subtle" className="opacity-45" />}
      <div className="relative z-10 mx-auto max-w-6xl px-6">
        {badge && (
          <span
            className="hero-rise mb-4 inline-block px-3 py-1 text-xs font-bold uppercase tracking-widest"
            style={{
              animationDelay: "0s",
              background: "var(--color-rl-text-primary)",
              color: "var(--color-rl-surface-canvas)",
            }}
          >
            {badge}
          </span>
        )}

        <h1
          style={{
            animationDelay: badge ? "0.08s" : "0s",
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: "clamp(3rem, 10vw, 7rem)",
            lineHeight: 1,
          }}
          className="hero-rise text-balance text-rl-text-primary"
        >
          {highlightRunluv(title)}
        </h1>

        {subtitle && (
          <p
            style={{ animationDelay: badge ? "0.18s" : "0.1s", fontFamily: "'Inter', sans-serif" }}
            className="hero-rise mt-4 max-w-2xl text-lg text-pretty text-rl-text-secondary"
          >
            {subtitle}
          </p>
        )}

        {children && (
          <div className="hero-rise mt-8" style={{ animationDelay: badge ? "0.28s" : "0.2s" }}>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
