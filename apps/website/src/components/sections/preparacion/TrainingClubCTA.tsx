import { m } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ACCENT, ACCENT_INK, EASE } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

export function TrainingClubCTA() {
  return (
    <section
      className="relative w-full overflow-hidden py-24"
      style={{
        background:
          "linear-gradient(180deg, var(--color-rl-surface-subtle) 0%, var(--color-rl-surface-overlay) 100%)",
      }}
    >
      <div
        aria-hidden="true"
        className="animate-blob pointer-events-none absolute left-1/2 top-0 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgb(var(--color-rl-accent-rgb) / 0.09), transparent 70%)",
        }}
      />
      <m.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.55, ease: EASE }}
        className="relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-6 px-6 text-center"
      >
        <p className="text-xs font-bold uppercase tracking-[0.3em]" style={{ color: ACCENT_INK }}>
          Comunidad
        </p>
        <h2
          className="text-balance text-5xl uppercase leading-none tracking-wide text-white sm:text-6xl md:text-7xl"
          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
        >
          Entrena con tu <span style={{ color: ACCENT_INK }}>club</span>
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-white/70">
          Encuentra un club de running o un coach cerca de ti y prepárate en comunidad para tu
          próximo desafío runluv®.
        </p>
        <PageLink
          to="/gimnasios"
          className="glow-accent inline-flex min-h-12 items-center gap-2 px-8 py-4 text-sm font-bold uppercase tracking-widest text-black transition-[transform,filter] duration-[160ms] ease-out-strong hover:brightness-95 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
          style={{ background: ACCENT }}
        >
          Encuentra tu club
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </PageLink>
      </m.div>
    </section>
  );
}
