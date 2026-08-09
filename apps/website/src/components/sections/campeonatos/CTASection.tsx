import { m } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { ACCENT, ACCENT_INK, EASE } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

export function CTASection({ seasonName }: { seasonName: string }) {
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
        className="animate-blob pointer-events-none absolute left-1/2 top-0 h-120 w-120 -translate-x-1/2 rounded-full"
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
        <h2
          className="text-balance text-5xl uppercase leading-none tracking-wide text-white sm:text-6xl md:text-7xl"
          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
        >
          Tu primera vuelta <span style={{ color: ACCENT_INK }}>comienza aquí</span>
        </h2>
        <p className="max-w-md text-base leading-relaxed text-white/70">
          La {seasonName.toLowerCase()} es solo el inicio. Elige tu desafío, entrena, compite y
          forma parte de la comunidad runluv®.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <PageLink
            to="/eventos"
            className="glow-accent inline-flex items-center gap-2 px-8 py-4 text-sm font-bold uppercase tracking-widest text-black transition-[transform,filter] duration-160 ease-out-strong hover:brightness-95 active:scale-[0.96]"
            style={{ background: ACCENT }}
          >
            Ver eventos
            <ArrowRight className="h-4 w-4" />
          </PageLink>
          <PageLink
            to="/tu-nivel"
            className="inline-flex items-center px-8 py-4 text-sm font-bold uppercase tracking-widest text-white border border-white/40 transition-[border-color,background-color] duration-160 hover:border-white hover:bg-white/8 active:scale-[0.96]"
          >
            Encuentra tu desafío
          </PageLink>
        </div>
      </m.div>
    </section>
  );
}
