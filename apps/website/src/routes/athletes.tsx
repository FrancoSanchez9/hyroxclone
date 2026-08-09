import { createFileRoute } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { getSectionVisibility, isVisible } from "@/lib/site-sections";
import { getAthletes, getRecords } from "@/lib/content";
import { m } from "framer-motion";
import { PageHero } from "@/components/ui/PageHero";
import { Flag } from "@/components/sections/ranking/Flag";
import { EASE } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

function AthletesPage() {
  const { athletes, records, sections } = Route.useLoaderData();
  // Los ids son los de `site_sections` con page_id='athletes'.
  const show = (id: string) => isVisible(sections, id);

  return (
    <div style={{ background: "var(--color-rl-surface-canvas)", minHeight: "100dvh" }}>
      {show("athletes.hero") && (
        <PageHero
          inverted
          title="ATHLETES"
          subtitle="The world's best fitness racers compete at RunLuv events."
          badge="ELITE COMPETITION"
        />
      )}

      {/* Athletes grid */}
      {show("athletes.atletas") && (
        <section className="py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-6">
            <m.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE }}
              className="mb-12"
            >
              <h2
                className="text-5xl md:text-7xl font-normal leading-none text-white uppercase"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                PRO ATHLETES
              </h2>
            </m.div>

            {athletes.length === 0 && (
              <p className="border border-white/10 p-12 text-center text-sm text-white/40">
                Todavía no hay atletas publicados.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {athletes.map((athlete, i) => (
                <m.div
                  key={athlete.name}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: i * 0.08, ease: "easeOut" }}
                  className="group relative overflow-hidden"
                  style={{ background: "var(--color-rl-surface-raised)" }}
                >
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={athlete.imageUrl ?? "/images/1571019613454-1cb2f99b2d8b-400.webp"}
                      width={400}
                      height={267}
                      alt={athlete.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      style={{
                        outline:
                          "1px solid color-mix(in srgb, var(--color-white) 10%, transparent)",
                      }}
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black via-black/20 to-transparent" />
                    <div
                      className="absolute top-3 left-3 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-rl-surface-canvas"
                      style={{ background: "var(--color-rl-text-primary)" }}
                    >
                      {athlete.division}
                    </div>
                    <div
                      className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-sm font-bold text-rl-surface-canvas"
                      style={{ background: "var(--color-rl-text-primary)" }}
                    >
                      #{athlete.rank}
                    </div>
                  </div>
                  <div className="p-5">
                    <h3
                      className="text-2xl font-normal leading-none tracking-wider text-white uppercase"
                      style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                    >
                      {athlete.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-2 text-sm text-white/50">
                      {athlete.flagCode && <Flag code={athlete.flagCode} />}
                      {athlete.country}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                      <span className="text-xs uppercase tracking-widest text-white/50">
                        Best Time
                      </span>
                      <span
                        className="text-xl font-normal tabular-nums text-white"
                        style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                      >
                        {athlete.bestMark}
                      </span>
                    </div>
                  </div>
                </m.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* World Records */}
      {show("athletes.records") && (
        <section
          style={{ background: "var(--color-rl-surface-subtle)" }}
          className="py-20 md:py-28"
        >
          <div className="mx-auto max-w-7xl px-6">
            <m.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE }}
              className="mb-12"
            >
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-white mb-3">
                All Time
              </p>
              <h2
                className="text-5xl md:text-7xl font-normal leading-none text-white uppercase"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                WORLD RECORDS
              </h2>
            </m.div>

            {records.length === 0 && (
              <p className="border border-white/10 p-12 text-center text-sm text-white/40">
                Todavía no hay récords registrados.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {records.map((record, i) => (
                <m.div
                  key={record.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: i * 0.08, ease: "easeOut" }}
                  className="p-6 flex items-center justify-between"
                  style={{
                    background: "var(--color-rl-surface-raised)",
                    border: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)",
                  }}
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white mb-1">
                      {record.division}
                    </p>
                    <h3
                      className="text-xl font-normal text-white uppercase"
                      style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                    >
                      {record.athleteName}
                    </h3>
                    <p className="text-xs text-white/50 mt-0.5">{record.year}</p>
                  </div>
                  <span
                    className="text-3xl font-normal tabular-nums text-white"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    {record.mark}
                  </span>
                </m.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Elite 15 */}
      {show("athletes.cta-elite15") && (
        <section className="py-20">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <m.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-white mb-4">
                Elite Program
              </p>
              <h2
                className="text-5xl md:text-7xl font-normal leading-none text-white uppercase mb-6"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                ELITE 15 PROGRAM
              </h2>
              <p className="text-white/50 max-w-xl mx-auto mb-8 leading-relaxed">
                The top 15 athletes in the world compete for the RunLuv World Championship title.
                Are you ready to join the elite?
              </p>
              <PageLink
                to="/elite-15"
                className="inline-flex items-center justify-center h-12 px-8 text-sm font-bold uppercase tracking-widest text-rl-surface-canvas bg-rl-text-primary hover:bg-rl-text-primary/90 transition-[transform,background-color] duration-[160ms] ease-out-strong active:scale-[0.96]"
              >
                Learn About Elite 15
              </PageLink>
            </m.div>
          </div>
        </section>
      )}
    </div>
  );
}

export const Route = createFileRoute("/athletes")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("athletes"),
  loader: async () => {
    const [athletes, records, sections] = await Promise.all([
      getAthletes(),
      getRecords(),
      getSectionVisibility(),
    ]);
    return { athletes, records, sections };
  },
  component: AthletesPage,
});
