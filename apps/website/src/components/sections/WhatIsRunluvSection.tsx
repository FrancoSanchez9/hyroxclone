import { Check } from "lucide-react";
import { ACCENT, ACCENT_INK } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

const bullets = [
  "Sin clasificación previa — todos pueden participar",
  "Modalidades para cada nivel",
  "Resultados y rankings oficiales en cada temporada",
];

export function WhatIsRunluvSection() {
  return (
    <section className="w-full" style={{ background: "var(--color-rl-surface-subtle)" }}>
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 md:py-28">
        <div className="flex flex-col gap-12 lg:flex-row lg:items-stretch lg:gap-16">
          <div className="flex flex-1 flex-col justify-center">
            <h2
              className="text-[clamp(3.5rem,9vw,7.5rem)] font-normal leading-none tracking-wide text-white uppercase text-balance"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              ¿QUÉ ES{" "}
              <span
                style={{
                  background: ACCENT,
                  padding: "0 8px",
                  color: "#000",
                  display: "inline-block",
                }}
              >
                RUNLUV
              </span>
              ?
            </h2>
          </div>

          <div
            className="lg:w-[45%] relative overflow-hidden rounded-lg"
            style={{ minHeight: "360px" }}
          >
            <img
              src="/images/1552674605-db6ffd4facb5-900x600.webp"
              width={900}
              height={600}
              alt="Corredores en un evento runluv®"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center"
              style={{
                outline: "1px solid color-mix(in srgb, var(--color-white) 10%, transparent)",
              }}
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-xs font-bold uppercase tracking-widest text-rl-accent-ink">
                LA EXPERIENCIA RUNLUV®
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-12 lg:flex-row lg:items-start lg:gap-20">
          <div className="flex flex-1 flex-col gap-6">
            <p className="text-lg leading-relaxed text-white/80 sm:text-xl text-pretty">
              runluv® es una experiencia de running que transforma los autódromos en escenarios
              donde corredores de todos los niveles descubren hasta dónde son capaces de llegar.
            </p>
            <p className="text-base leading-relaxed text-white/55 text-pretty">
              A lo largo de la temporada, los participantes eligen el desafío que mejor se adapta a
              su nivel, recorren el circuito y reciben un resultado oficial que marca el inicio del
              siguiente desafío.
            </p>
            <p
              className="text-lg font-bold uppercase tracking-wide text-rl-accent-ink text-pretty"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Bienvenido a la comunidad runluv®
            </p>

            <ul className="flex flex-col gap-3">
              {bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-rl-accent-ink"
                    aria-hidden="true"
                  />
                  <span className="text-sm leading-relaxed text-white/70 sm:text-base">
                    {bullet}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-3 pt-2">
              <PageLink
                to="/la-carrera"
                className="inline-flex items-center justify-center h-12 px-7 text-sm font-bold uppercase tracking-widest text-rl-surface-canvas bg-rl-text-primary hover:bg-rl-text-primary/90 transition-[transform,background-color] duration-[160ms] ease-out-strong active:scale-[0.96]"
              >
                Descubre la carrera
              </PageLink>
              <PageLink
                to="/tu-nivel"
                className="inline-flex items-center justify-center h-12 px-7 text-sm font-bold uppercase tracking-widest text-rl-accent-ink border border-rl-accent-ink/50 hover:border-rl-accent-ink hover:bg-rl-accent-ink/10 transition-[border-color,background-color] duration-[160ms] active:scale-[0.96]"
              >
                Encuentra tu desafío
              </PageLink>
            </div>
          </div>
        </div>

        {/* Sport marquee — constant motion, linear by definition */}
        <div className="mt-14 overflow-hidden border-y border-white/10 py-5" aria-hidden="true">
          <div className="animate-marquee flex w-max whitespace-nowrap">
            {[0, 1].map((half) => (
              <div key={half} className="flex items-center pr-10">
                {["CORRE", "COMPITE", "VUELVE", "RUNLUV®"].map((word) => (
                  <span key={word} className="flex items-center gap-10 pr-10">
                    <span
                      className="text-5xl uppercase leading-none md:text-6xl"
                      style={
                        word === "RUNLUV®"
                          ? { fontFamily: "'Bebas Neue', sans-serif", color: ACCENT_INK }
                          : {
                              fontFamily: "'Bebas Neue', sans-serif",
                              color: "transparent",
                              WebkitTextStroke:
                                "1.5px color-mix(in srgb, var(--color-white) 50%, transparent)",
                            }
                      }
                    >
                      {word}
                    </span>
                    <span className="h-2 w-2 rounded-full bg-rl-accent" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
