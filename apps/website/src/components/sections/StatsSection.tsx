import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

import { useInViewOnce } from "@/lib/useInViewOnce";
import { ACCENT } from "@/lib/theme";
import {
  GRAND_FINAL_STOPS,
  QUALIFYING_STOPS,
  RACE_FORMAT_COUNT_HEADLINE,
  SEASON_CITIES,
} from "@/data/season-facts";

interface Stat {
  prefix?: string;
  value: number;
  suffix: string;
  label: string;
}

/** Un sitio en es-MX no formatea números con `en-US`. */
const formatNumber = (n: number) => n.toLocaleString("es-MX");

// Las cuatro cifras salen de `data/season-facts.ts`, no de literales. Cuando
// estaban escritas a mano esta sección anunciaba "3 Modalidades" mientras otras
// tres pantallas del sitio decían 6, 4 y 5.
const stats: Stat[] = [
  { value: SEASON_CITIES, suffix: "", label: "Ciudades" },
  { value: RACE_FORMAT_COUNT_HEADLINE, suffix: "", label: "Modalidades" },
  { value: QUALIFYING_STOPS, suffix: "", label: "Sedes clasificatorias" },
  { value: GRAND_FINAL_STOPS, suffix: "", label: "Gran Final" },
];

function AnimatedNumber({
  value,
  suffix,
  prefix,
}: {
  value: number;
  suffix: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(ref, "0px 0px -10%");

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (!inView) {
      // Sólo se llega aquí en el cliente y con la cifra fuera de pantalla: ponerla
      // en cero para que la cuenta tenga de dónde subir no lo ve nadie.
      element.textContent = "0";
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.textContent = formatNumber(value);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const update = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      element.textContent = formatNumber(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(frame);
      // Si el efecto se interrumpe a media cuenta, la cifra se queda en su valor
      // real y no en un número intermedio inventado.
      element.textContent = formatNumber(value);
    };
  }, [inView, value]);

  return (
    <span
      aria-label={`${prefix ?? ""}${formatNumber(value)}${suffix}`}
      className="font-display text-[clamp(3rem,6vw,5rem)] leading-none tracking-wide text-black"
    >
      {prefix}
      {/* El HTML servido lleva la cifra REAL. Antes servía "0" y sólo llegaba a 5 si
          el JS corría: durante ese hueco la página anunciaba "0 Ciudades", que es
          información falsa. La animación cuenta encima del valor verdadero. */}
      <span ref={ref} aria-hidden="true">
        {formatNumber(value)}
      </span>
      {suffix}
    </span>
  );
}

function StatItem({ stat, index, total }: { stat: Stat; index: number; total: number }) {
  const isLast = index === total - 1;

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center px-6 py-10 text-center",
        "col-span-1",
        !isLast && "md:border-r md:border-black/15",
      )}
    >
      <AnimatedNumber value={stat.value} suffix={stat.suffix} prefix={stat.prefix} />
      <p className="mt-3 max-w-[160px] text-sm font-medium uppercase tracking-widest text-black/60">
        {stat.label}
      </p>
    </div>
  );
}

export function StatsSection() {
  return (
    <section
      className="relative w-full overflow-hidden"
      style={{
        background: ACCENT,
        backgroundImage: "radial-gradient(circle, rgba(0,0,0,0.1) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }}
    >
      {/* Drifting emerald shade keeps the flat lime field alive (compositor-only) */}
      <div
        aria-hidden="true"
        className="animate-blob-slow pointer-events-none absolute -top-1/2 left-1/4 h-[42rem] w-[42rem] rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(0,120,60,0.22), transparent 70%)",
          filter: "blur(70px)",
        }}
      />
      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <p className="mx-auto max-w-2xl text-xl font-medium italic leading-relaxed text-black/85 sm:text-2xl">
            &ldquo;Una carrera. Un estándar. Una comunidad.&rdquo;
          </p>
          <div className="mx-auto mt-6 h-px w-24 bg-black" />
        </div>

        <div className="relative">
          <div className="absolute inset-x-0 top-0 hidden h-px bg-black/15 md:block" />
          <div className="absolute inset-x-0 bottom-0 hidden h-px bg-black/15 md:block" />

          <div className="grid grid-cols-2 md:grid-cols-4">
            {stats.map((stat, index) => (
              <StatItem key={stat.label} stat={stat} index={index} total={stats.length} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
