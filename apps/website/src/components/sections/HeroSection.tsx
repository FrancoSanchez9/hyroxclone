import { ArrowRight, ChevronDown } from "lucide-react";
import { type RunluvEvent } from "@/data/events";
import { CountdownStrip } from "@/components/sections/CountdownStrip";
import { AuroraBackground } from "@/components/ui/AuroraBackground";
import { ACCENT, ACCENT_INK } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

const TITLE_LINES: { text: string; accent?: boolean; outline?: boolean }[] = [
  { text: "DESCUBRE" },
  { text: "DE QUÉ ESTÁS", accent: true },
  { text: "HECHO", outline: true },
];

export function HeroSection({ event }: { event: RunluvEvent }) {
  return (
    <section
      className="stay-dark relative flex min-h-dvh w-full flex-col overflow-hidden"
      style={{ background: "#000" }}
      aria-label="Hero"
    >
      {/* Native scroll-driven parallax keeps Motion out of the critical route. */}
      <div
        className="hero-parallax pointer-events-none absolute inset-x-0 -top-[15%] h-[115%] w-full"
        aria-hidden="true"
      >
        <img
          src="/images/1461896836934-ffe607ba8211-1280.webp"
          width={1280}
          height={853}
          alt=""
          loading="eager"
          fetchPriority="high"
          className="hero-zoom h-full w-full object-cover object-center opacity-45"
        />
      </div>

      {/* Overlays */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/70 via-black/25 to-black/85" />
      {/* Aurora — lime/emerald/cyan fields drifting over the darkened photo */}
      <AuroraBackground intensity="strong" className="z-[2] opacity-70" />
      {/* Breathing lime energy */}
      <div
        className="hero-glow pointer-events-none absolute inset-0 z-[3]"
        style={{
          background: `radial-gradient(ellipse 70% 50% at 50% 0%, rgba(212,255,0,0.10) 0%, rgba(0,230,138,0.04) 45%, transparent 70%)`,
        }}
      />
      {/* One-shot diagonal light streak (behind the text, over the image) */}
      <div
        aria-hidden="true"
        className="hero-sweep pointer-events-none absolute inset-y-0 left-0 z-[5] w-1/3"
        style={{
          background:
            "linear-gradient(100deg, transparent 0%, rgba(212,255,0,0.10) 42%, rgba(255,255,255,0.22) 50%, rgba(212,255,0,0.10) 58%, transparent 100%)",
        }}
      />
      {/* Grain texture */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")",
          backgroundRepeat: "repeat",
          backgroundSize: "128px 128px",
          opacity: 0.07,
        }}
      />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pb-44 pt-28 text-center sm:px-6 sm:pt-32">
        {/* El titular ES el CTA hacia el test — sin apariencia de botón. */}
        <PageLink
          to="/tu-nivel"
          aria-label="Descubre de qué estás hecho — haz el test y encuentra tu reto"
          className="group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-8"
        >
          <h1
            aria-label="Descubre de qué estás hecho"
            className="uppercase leading-[0.92] tracking-tight text-white transition-[filter] duration-200 group-hover:brightness-110"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            {TITLE_LINES.map((line, i) => (
              <span
                key={line.text}
                aria-hidden="true"
                className="block overflow-hidden pb-[0.04em]"
              >
                <span
                  className="hero-line text-[clamp(3.6rem,12vw,9rem)]"
                  style={{
                    animationDelay: `${(0.15 + i * 0.05).toFixed(2)}s`,
                    ...(line.accent
                      ? { color: ACCENT_INK }
                      : line.outline
                        ? {
                            color: "transparent",
                            WebkitTextStroke: "2px rgba(255,255,255,0.85)",
                          }
                        : {}),
                  }}
                >
                  {line.text}
                </span>
              </span>
            ))}
          </h1>

          {/* Accent bar wipes in under the headline; grows on hover as the only affordance */}
          <span
            aria-hidden="true"
            className="hero-underline mt-6 block h-[4px] w-28 origin-left transition-transform duration-300 ease-out group-hover:scale-x-[1.571] sm:mt-7"
            style={{ background: ACCENT_INK, boxShadow: "0 0 24px rgba(212,255,0,0.55)" }}
          />

          {/* Affordance táctil: en móvil no hay hover, esta leyenda invita al tap */}
          <span
            aria-hidden="true"
            className="hero-rise mt-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] text-white/70 transition-colors duration-200 group-hover:text-white"
            style={{ animationDelay: "0.4s" }}
          >
            Descubre tu reto
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
              style={{ color: ACCENT_INK }}
            />
          </span>
        </PageLink>

        <div
          className="hero-rise mt-8 flex w-full flex-col items-stretch justify-center gap-4 sm:mt-9 sm:w-auto sm:flex-row sm:items-center"
          style={{ animationDelay: "0.45s" }}
        >
          <PageLink
            to={event.registrationUrl}
            className="btn-sheen inline-flex items-center justify-center gap-2 px-8 py-4 text-sm font-bold uppercase tracking-widest text-black transition-[transform,filter] duration-[160ms] ease-out-strong hover:brightness-95 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            style={{ background: ACCENT, boxShadow: "0 0 40px rgba(212,255,0,0.3)" }}
          >
            Inscríbete a La Última Vuelta
          </PageLink>
        </div>
      </div>

      {/* Scroll cue — just above the countdown strip. Hidden on mobile where the
          strip stacks and would collide with it. */}
      <div
        aria-hidden="true"
        className="animate-scroll-cue pointer-events-none absolute bottom-32 left-1/2 z-10 hidden -translate-x-1/2 text-white/55 md:block"
      >
        <ChevronDown className="h-6 w-6" strokeWidth={1.5} />
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-10">
        <CountdownStrip event={event} />
      </div>
    </section>
  );
}
