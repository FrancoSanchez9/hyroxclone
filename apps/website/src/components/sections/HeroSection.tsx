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
      style={{ background: "var(--color-rl-surface-canvas)" }}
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
      {/* Aurora — la ÚNICA del home. Antes había cuatro montadas a la vez (hero,
          desafíos, próximas carreras y pase) = 12 capas de blur(80px) animadas en
          paralelo. Se queda la del hero, y se queda más presente. */}
      <AuroraBackground intensity="strong" className="z-[2] opacity-85" />
      {/* Breathing lime energy */}
      <div
        className="hero-glow pointer-events-none absolute inset-0 z-[3]"
        style={{
          background: `radial-gradient(ellipse 70% 50% at 50% 0%, rgb(var(--color-rl-accent-rgb) / 0.12) 0%, rgba(0,230,138,0.05) 45%, transparent 70%)`,
        }}
      />
      {/* One-shot diagonal light streak (behind the text, over the image) */}
      <div
        aria-hidden="true"
        className="hero-sweep pointer-events-none absolute inset-y-0 left-0 z-[5] w-1/3"
        style={{
          background:
            "linear-gradient(100deg, transparent 0%, rgb(var(--color-rl-accent-rgb) / 0.10) 42%, rgba(255,255,255,0.22) 50%, rgb(var(--color-rl-accent-rgb) / 0.10) 58%, transparent 100%)",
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
        {/* El titular vuelve a ser un titular. Cuando ERA un enlace al test, el hero
            tenía cinco focos compitiendo (h1→/tu-nivel, CTA lima→inscripción, cue,
            countdown y navbar) y el destino de conversión era el que menos pesaba.
            Ahora sólo hay dos acciones y están jerarquizadas. */}
        <h1
          aria-label="Descubre de qué estás hecho"
          className="uppercase leading-[0.92] tracking-tight text-white"
          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
        >
          {TITLE_LINES.map((line, i) => (
            <span key={line.text} aria-hidden="true" className="block overflow-hidden pb-[0.04em]">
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

        {/* Barra de acento bajo el titular — remate gráfico, ya no una affordance. */}
        <span
          aria-hidden="true"
          className="hero-underline glow-accent-sm mt-6 block h-[4px] w-28 sm:mt-7"
          style={{ background: ACCENT_INK }}
        />

        <div
          className="hero-rise mt-9 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4"
          style={{ animationDelay: "0.4s" }}
        >
          {/* Acción primaria: inscribirse. Es el único relleno lima del hero. */}
          <PageLink
            to={event.registrationUrl}
            className="btn-sheen glow-accent inline-flex items-center justify-center gap-2 px-8 py-4 text-sm font-bold uppercase tracking-widest text-black transition-[transform,filter] duration-[160ms] ease-out-strong hover:brightness-95 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            style={{ background: ACCENT }}
          >
            Inscríbete a La Última Vuelta
          </PageLink>

          {/* Acción secundaria explícita: el test baja de titular a botón de contorno. */}
          <PageLink
            to="/tu-nivel"
            className="group inline-flex items-center justify-center gap-2 border border-white/35 px-8 py-4 text-sm font-bold uppercase tracking-widest text-white transition-[border-color,background-color] duration-[160ms] hover:border-white hover:bg-white/10 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
          >
            Descubre tu reto
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              style={{ color: ACCENT_INK }}
              aria-hidden="true"
            />
          </PageLink>
        </div>

        {/* Pista de scroll — en el flujo del contenido, así tiene presencia también en
            móvil (donde más falta hace) sin chocar con la franja apilada de abajo. */}
        <span
          aria-hidden="true"
          className="animate-scroll-cue pointer-events-none mt-10 inline-block text-white/70"
        >
          <ChevronDown className="h-6 w-6" strokeWidth={1.5} />
        </span>
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-10">
        <CountdownStrip event={event} />
      </div>
    </section>
  );
}
