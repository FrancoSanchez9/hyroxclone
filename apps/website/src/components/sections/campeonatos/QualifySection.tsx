import { Trophy, ArrowRight } from "lucide-react";
import { type RunluvEvent } from "@/data/events";
import { AnimatedTitle } from "@/components/ui/AnimatedTitle";
import { Reveal } from "@/components/ui/Reveal";
import { ACCENT, ACCENT_INK } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";
import { formatDateShort } from "@/lib/formatDate";

export function QualifySection({ events }: { events: RunluvEvent[] }) {
  // La última parada del calendario es la Gran Final; las anteriores, clasificatorias.
  const qualifiers = events.slice(0, -1);
  const final = events[events.length - 1];

  // Sin calendario no hay Gran Final que anunciar. Antes se desreferenciaba `final`
  // a ciegas y vaciar el calendario desde el panel tiraba la página entera.
  if (!final) {
    return (
      <section className="w-full bg-rl-dark py-20 md:py-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p
            className="mb-4 text-xs font-bold uppercase tracking-[0.3em]"
            style={{ color: ACCENT_INK }}
          >
            Clasificación
          </p>
          <AnimatedTitle
            text="EL CAMINO A LA GRAN FINAL"
            accent={["FINAL"]}
            className="text-4xl text-white sm:text-5xl md:text-6xl"
          />
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
            El calendario de la temporada aún no está publicado. En cuanto se confirmen las sedes,
            el camino a la Gran Final aparecerá aquí.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="relative w-full overflow-hidden bg-rl-dark py-20 md:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent, transparent 119px, color-mix(in srgb, var(--color-white) 2%, transparent) 119px, color-mix(in srgb, var(--color-white) 2%, transparent) 120px)",
        }}
      />
      <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 max-w-2xl">
          <p
            className="mb-4 text-xs font-bold uppercase tracking-[0.3em]"
            style={{ color: ACCENT_INK }}
          >
            Clasificación
          </p>
          <AnimatedTitle
            text="EL CAMINO A LA GRAN FINAL"
            accent={["FINAL"]}
            className="text-4xl text-white sm:text-5xl md:text-6xl"
          />
          <p className="mt-4 text-sm leading-relaxed text-white/70 sm:text-base">
            Cada sede suma al ranking runluv® según tu modalidad, categoría y grupo de edad. Los
            mejores de la temporada se reúnen en la Ciudad de México.
          </p>
        </div>

        {/* Roadmap — vertical connected path */}
        <div className="relative pl-12 sm:pl-16">
          {/* Connecting line */}
          <div
            className="absolute left-[1.15rem] top-2 bottom-2 w-px sm:left-[1.65rem]"
            style={{
              background:
                "linear-gradient(180deg, rgb(var(--color-rl-accent-rgb) / 0.5), rgb(var(--color-rl-accent-rgb) / 0.15))",
            }}
            aria-hidden="true"
          />

          {qualifiers.map((event, i) => (
            <Reveal key={event.id} delay={i * 0.04} className="relative pb-6">
              {/* Node */}
              <span
                className="absolute -left-12 flex h-9 w-9 items-center justify-center border tabular-nums text-lg leading-none sm:-left-16 sm:h-11 sm:w-11"
                style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  borderColor: "rgb(var(--color-rl-accent-rgb) / 0.4)",
                  color: ACCENT_INK,
                  background: "var(--color-rl-surface-subtle)",
                }}
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, "0")}
              </span>

              <PageLink
                to={event.registrationUrl}
                className="group flex flex-col gap-1 border border-white/10 border-l-2 border-l-transparent bg-white/[0.03] p-5 transition-colors duration-200 hover:border-l-rl-accent-ink"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3
                    className="text-2xl uppercase leading-none tracking-wide text-white transition-colors duration-200 group-hover:text-rl-accent-ink"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    {event.name}
                  </h3>
                  <ArrowRight className="h-4 w-4 shrink-0 text-white/60 transition-[color,transform] duration-200 group-hover:translate-x-1 group-hover:text-rl-accent-ink" />
                </div>
                <p className="text-xs uppercase tracking-widest" style={{ color: ACCENT_INK }}>
                  {formatDateShort(event.date)}
                </p>
                <p className="text-sm text-white/65">
                  {event.venue} — {event.city}
                </p>
              </PageLink>
            </Reveal>
          ))}

          {/* Gran Final node */}
          <Reveal delay={0.12} className="relative">
            <span
              className="absolute -left-12 flex h-9 w-9 items-center justify-center sm:-left-16 sm:h-11 sm:w-11"
              style={{ background: ACCENT }}
              aria-hidden="true"
            >
              <Trophy className="h-4 w-4 text-black sm:h-5 sm:w-5" />
            </span>

            <PageLink
              to={final.registrationUrl}
              className="group block overflow-hidden p-6"
              style={{ background: ACCENT }}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-black/70">
                Gran Final · {formatDateShort(final.date)}
              </p>
              <h3
                className="mt-1 text-3xl uppercase leading-none tracking-wide text-black sm:text-4xl"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                {final.name}
              </h3>
              <p className="mt-1 text-sm font-medium text-black/70">
                {final.venue} — {final.city}
              </p>
            </PageLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
