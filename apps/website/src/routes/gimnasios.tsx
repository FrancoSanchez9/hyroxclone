import { createFileRoute } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { getSectionVisibility, isVisible } from "@/lib/site-sections";
import { getGyms, GYM_LEVEL_LABEL } from "@/lib/content";
import { useState } from "react";
import { m } from "framer-motion";
import { Search, MapPin, Star, Trophy, Zap, ArrowRight, RotateCcw } from "lucide-react";
import { AnimatedTitle } from "@/components/ui/AnimatedTitle";
import { cn } from "@/lib/utils";
import { ACCENT, ACCENT_INK, EASE } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

const tiers = [
  {
    icon: Star,
    name: "runluv® Running Club",
    level: "Nivel 1",
    description:
      "El punto de entrada. Clubes que ofrecen entrenamiento de running con la metodología runluv® y comunidad para tu primer desafío.",
  },
  {
    icon: Trophy,
    name: "runluv® Performance Centre",
    level: "Nivel 2",
    description:
      "Nivel premium. Coaches con certificación avanzada, planes personalizados y preparación específica para cada modalidad.",
  },
  {
    icon: Zap,
    name: "runluv® Performance Academy",
    level: "Nivel 3",
    description:
      "El nivel más alto. Formación de coaches y centro de excelencia para corredores de alto rendimiento.",
  },
];

const FILTERS = ["Todos", "Running Club", "Performance Centre"] as const;
type Filter = (typeof FILTERS)[number];

function GimnasiasPage() {
  const { clubs, sections } = Route.useLoaderData();
  // Los ids son los de `site_sections` con page_id='gimnasios'.
  const show = (id: string) => isVisible(sections, id);
  const [searchValue, setSearchValue] = useState("");
  const [filter, setFilter] = useState<Filter>("Todos");

  const q = searchValue.trim().toLowerCase();
  const visible = clubs.filter((c) => {
    const matchesType = filter === "Todos" || GYM_LEVEL_LABEL[c.level] === filter;
    const matchesSearch =
      !q || c.city.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  return (
    <div
      className="min-h-dvh text-white"
      style={{
        background:
          "linear-gradient(180deg, var(--color-rl-surface-subtle) 0%, var(--color-rl-surface-subtle) 70%, var(--color-rl-surface-overlay) 100%)",
      }}
    >
      {/* Hero */}
      {show("gimnasios.hero") && (
        <section className="stay-dark relative overflow-hidden px-6 pb-14 pt-32 md:pt-40">
          <m.img
            src="/images/1517649763962-0c623066013b-1920.webp"
            width={1920}
            height={1280}
            alt=""
            aria-hidden="true"
            loading="eager"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-20 grayscale"
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2.4, ease: EASE }}
          />
          <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/70 via-black/50 to-[#0a0a0a]" />
          <div
            aria-hidden="true"
            className="animate-blob pointer-events-none absolute -right-40 top-0 h-[30rem] w-[30rem] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgb(var(--color-rl-accent-rgb) / 0.09), transparent 70%)",
            }}
          />
          <div className="relative z-10 mx-auto max-w-7xl">
            <m.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
              className="mb-4 inline-block text-xs font-bold uppercase tracking-[0.3em]"
              style={{ color: ACCENT_INK }}
            >
              Comunidad runluv®
            </m.span>
            <AnimatedTitle
              as="h1"
              text="ENCUENTRA TU CLUB"
              accent={["CLUB"]}
              className="text-[clamp(2.6rem,8vw,6rem)] text-white"
            />
            <m.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.4 }}
              className="mt-6 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg"
            >
              Clubes de running y coaches certificados con la metodología runluv® en toda la
              República. Entrena en comunidad y llega listo a tu próxima carrera.
            </m.p>
          </div>
        </section>
      )}

      {/* Certification tiers */}
      {show("gimnasios.niveles") && (
        <section className="border-t border-white/10 px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-12 max-w-2xl">
              <p
                className="mb-4 text-xs font-bold uppercase tracking-[0.3em]"
                style={{ color: ACCENT_INK }}
              >
                Certificación
              </p>
              <AnimatedTitle
                text="NIVELES DE CLUB"
                accent={["CLUB"]}
                className="text-5xl text-white sm:text-6xl"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {tiers.map((tier, i) => {
                const Icon = tier.icon;
                return (
                  <m.div
                    key={tier.name}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.45, delay: i * 0.08, ease: EASE }}
                    whileHover={{ y: -4 }}
                    className="flex h-full flex-col gap-4 border border-white/10 border-t-2 border-t-transparent bg-white/[0.03] p-7 transition-colors duration-200 hover:border-t-rl-accent-ink"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Icon size={28} style={{ color: ACCENT_INK }} aria-hidden="true" />
                      <span
                        className="border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest"
                        style={{
                          borderColor: "rgb(var(--color-rl-accent-rgb) / 0.4)",
                          color: ACCENT_INK,
                        }}
                      >
                        {tier.level}
                      </span>
                    </div>
                    <h3
                      className="text-2xl uppercase leading-none tracking-wide text-white"
                      style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                    >
                      {tier.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-white/70">{tier.description}</p>
                  </m.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Directory */}
      {show("gimnasios.directorio") && (
        <section className="border-t border-white/10 px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 max-w-2xl">
              <p
                className="mb-4 text-xs font-bold uppercase tracking-[0.3em]"
                style={{ color: ACCENT_INK }}
              >
                Directorio
              </p>
              <AnimatedTitle
                text="BUSCA TU CLUB"
                accent={["CLUB"]}
                className="text-5xl text-white sm:text-6xl"
              />
            </div>

            {/* Search + filters */}
            <div className="mb-8 flex flex-col gap-4">
              <div className="relative max-w-xl">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Buscar por ciudad o nombre"
                  placeholder="Busca por ciudad o nombre del club…"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  className="min-h-11 w-full border border-white/15 bg-white/[0.04] py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-white/60 transition-[border-color] duration-150 focus:border-rl-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={cn(
                      "inline-flex min-h-11 items-center border px-4 text-xs font-semibold uppercase tracking-widest transition-[background-color,border-color,color] duration-150 active:scale-[0.96]",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink",
                      filter === f
                        ? "border-rl-accent-ink bg-rl-accent text-black"
                        : "border-white/15 text-white/70 hover:border-white/50 hover:text-white",
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {visible.length === 0 ? (
              <div className="flex flex-col items-center gap-4 py-16 text-center">
                <p className="text-sm uppercase tracking-widest text-white/70">
                  {clubs.length === 0
                    ? "Todavía no hay clubes afiliados publicados"
                    : `No encontramos clubes para "${searchValue}"`}
                </p>
                {clubs.length > 0 && (searchValue !== "" || filter !== "Todos") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchValue("");
                      setFilter("Todos");
                    }}
                    className="inline-flex min-h-11 items-center gap-2 border border-white/25 px-5 text-xs font-bold uppercase tracking-widest text-white/80 transition-colors duration-150 hover:border-white/60 hover:text-white active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {visible.map((club, i) => (
                  <m.div
                    key={club.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.4, delay: i * 0.05, ease: EASE }}
                    whileHover={{ y: -3 }}
                    className="group flex flex-col gap-3 border border-white/10 border-l-2 border-l-transparent bg-white/[0.03] p-5 transition-colors duration-200 hover:border-l-rl-accent-ink"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3
                        className="text-2xl uppercase leading-none tracking-wide text-white transition-colors duration-200 group-hover:text-rl-accent-ink"
                        style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                      >
                        {club.name}
                      </h3>
                      <span
                        className={cn(
                          "shrink-0 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest",
                          club.level !== "running_club"
                            ? "border-transparent bg-rl-accent text-black"
                            : "border-white/20 text-white/70",
                        )}
                      >
                        {GYM_LEVEL_LABEL[club.level]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-white/70">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: ACCENT_INK }}
                        aria-hidden="true"
                      />
                      {club.address ? `${club.city} — ${club.address}` : club.city}
                    </div>
                  </m.div>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-col items-center gap-4 border border-white/10 p-8 text-center sm:flex-row sm:justify-between sm:text-left">
              <p className="text-sm text-white/70">
                ¿No encuentras tu ciudad? Ayúdanos a expandir la red runluv®.
              </p>
              <PageLink
                to="/afiliaciones"
                className="inline-flex min-h-11 shrink-0 items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-widest text-black transition-[transform,filter] duration-[160ms] hover:brightness-95 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
                style={{ background: ACCENT }}
              >
                Afiliar mi club
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </PageLink>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export const Route = createFileRoute("/gimnasios")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("gimnasios"),
  loader: async () => {
    const [clubs, sections] = await Promise.all([getGyms(), getSectionVisibility()]);
    return { clubs, sections };
  },
  head: () => ({
    meta: [
      { title: "Clubes | runluv® — Entrena en tu Ciudad" },
      {
        name: "description",
        content:
          "Encuentra clubes de running y coaches certificados runluv® en toda México. Entrena en comunidad y prepárate para competir. Busca por ciudad.",
      },
    ],
  }),
  component: GimnasiasPage,
});
