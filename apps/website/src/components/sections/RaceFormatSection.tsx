import { Badge } from "@/components/ui/Badge";
import { AnimatedTitle } from "@/components/ui/AnimatedTitle";
import { ACCENT, ACCENT_INK } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

const modalities = [
  {
    id: "luv",
    number: "01",
    name: "La Última Vuelta",
    shortName: "LUV",
    tagline: "Resistencia con eliminación progresiva",
    description:
      "Desafío de resistencia continua donde los corredores deben completar cada vuelta antes de que se acabe el tiempo; si no lo logran, quedan eliminados.",
    characteristics: [
      "Sin pausas ni reinicios",
      "Eliminación progresiva",
      "Alto componente mental y estratégico",
    ],
    criterio:
      "Gana el último corredor que logra mantenerse en competencia cumpliendo el tiempo límite por vuelta.",
    categories: ["Individual Open", "Individual Pro", "Doubles", "Teams", "Corporate Teams"],
    circuito: "3 — 5 km por vuelta (según autódromo)",
    imageUrl: "/images/1461896836934-ffe607ba8211-800x1100.webp",
  },
  {
    id: "cpc",
    number: "02",
    name: "Cada Paso Cuenta",
    shortName: "4H",
    tagline: "Máxima distancia en 4 horas",
    description:
      "Desafío de acumulación de distancia donde los participantes buscan recorrer la mayor distancia posible dentro de un periodo de 4 horas.",
    characteristics: [
      "Ritmo libre",
      "Permite estrategias personales",
      "Ideal para todos los niveles",
    ],
    criterio: "Gana quien acumule mayor número de kilómetros al finalizar el tiempo oficial.",
    categories: ["Individual Open", "Individual Pro", "Doubles", "Teams", "Corporate Teams"],
    circuito: "4 horas continuas",
    imageUrl: "/images/1526676537331-7747bf8278fc-800x1100.webp",
  },
  {
    id: "tradicional",
    number: "03",
    name: "Carreras Tradicionales",
    shortName: "5K / 10K",
    tagline: "Velocidad y marca personal",
    description:
      "Formato clásico de running enfocado en velocidad y mejora de marca personal. Distancias de 5 y 10 kilómetros con salidas por bloques.",
    characteristics: [
      "Cronometraje mediante chip",
      "Salidas organizadas por bloques",
      "Ganadores por categoría de edad",
    ],
    criterio: "Mejor tiempo absoluto y ganadores por categoría de edad.",
    categories: ["Femenil / Varonil", "18–29", "30–39", "40–49", "50+"],
    circuito: "5 km y 10 km",
    imageUrl: "/images/1517836357463-d25dfeac3438-800x1100.webp",
  },
] as const;

function ModalityCard({ modality }: { modality: (typeof modalities)[number] }) {
  return (
    <div className="group h-full transition-[transform,box-shadow] duration-220 ease-out-strong hover:-translate-y-1.5 hover:shadow-[0_28px_70px_rgb(var(--color-rl-accent-rgb)/0.12)]">
      <div
        className="spotlight-card stay-dark relative flex h-full min-h-[560px] flex-col justify-end overflow-hidden rounded-lg border border-white/10"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
        }}
      >
        {/* Full-bleed photo — grayscale until hover */}
        <img
          src={modality.imageUrl}
          width={800}
          height={1100}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center grayscale transition-[transform,filter] duration-700 ease-out-strong group-hover:scale-105 group-hover:grayscale-0"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/70 to-black/20" />

        {/* Giant outlined number */}
        <span
          className="pointer-events-none absolute right-4 top-2 select-none leading-none tabular-nums"
          style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: "7rem",
            color: "transparent",
            WebkitTextStroke: "1.5px rgb(var(--color-rl-accent-rgb) / 0.45)",
          }}
          aria-hidden="true"
        >
          {modality.number}
        </span>

        {/* Content — bottom anchored, frosted glass over the photo */}
        <div className="relative z-10 flex flex-col gap-3 border-t border-white/10 bg-black/25 p-6 backdrop-blur-md">
          <span
            className="text-4xl leading-none tracking-wide uppercase sm:text-6xl"
            style={{ fontFamily: "'Bebas Neue', sans-serif", color: ACCENT_INK }}
          >
            {modality.shortName}
          </span>

          <div>
            <h3
              className="text-2xl leading-tight tracking-wide text-white uppercase"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              {modality.name}
            </h3>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/70">
              {modality.tagline}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-white/75">{modality.description}</p>

          <div className="flex items-center gap-2 border-y border-white/15 py-2.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
              Circuito
            </span>
            <span className="text-sm font-semibold tabular-nums text-rl-accent-ink">
              {modality.circuito}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {modality.categories.map((cat) => (
              <Badge
                key={cat}
                variant="outline"
                className="rounded-sm border-white/25 text-xs text-white/70 font-medium"
              >
                {cat}
              </Badge>
            ))}
          </div>

          <PageLink
            to="/eventos"
            className="btn-sheen mt-2 inline-flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-bold uppercase tracking-widest text-black transition-[transform,filter] duration-[160ms] ease-out-strong hover:brightness-95 active:scale-[0.96]"
            style={{ background: ACCENT }}
          >
            Inscríbete <span aria-hidden="true">→</span>
          </PageLink>
        </div>
      </div>
    </div>
  );
}

export function RaceFormatSection() {
  return (
    <section
      className="relative w-full overflow-hidden py-20 md:py-28"
      style={{
        background:
          "linear-gradient(180deg, var(--color-rl-surface-canvas) 0%, var(--color-rl-surface-subtle) 30%, var(--color-rl-surface-overlay) 100%)",
      }}
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-14 text-center">
          <Badge variant="outline" className="mb-5 border-white/25 text-white/70 tracking-[0.2em]">
            DESAFÍOS
          </Badge>
          <AnimatedTitle
            text="ELIGE TU DESAFÍO"
            accent={["DESAFÍO"]}
            className="text-5xl text-white text-balance sm:text-6xl md:text-7xl lg:text-8xl"
          />
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/65 sm:text-base text-balance">
            {/* Sin cifra a mano: estas tres tarjetas agrupan las cuatro modalidades de
                `data/season-facts.ts` (la tercera cubre 5K y 10K), así que escribir un
                número aquí era garantizar una contradicción con el resto del sitio. */}
            Modalidades diseñadas para diferentes formas de correr y competir.
          </p>
        </div>

        {/* Modality cards — 3 columns on desktop */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {modalities.map((modality) => (
            <ModalityCard key={modality.id} modality={modality} />
          ))}
        </div>

        {/* Footer CTA */}
        <div className="mt-12 flex justify-center">
          <a
            href="/la-carrera"
            className="group inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.15em] text-white/70 transition-colors duration-200 hover:text-white active:scale-[0.96]"
          >
            Ver todos los desafíos
            <span
              className="transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            >
              →
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
