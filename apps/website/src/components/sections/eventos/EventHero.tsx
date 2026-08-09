import { MapPin, Calendar, ChevronLeft, Flag } from "lucide-react";
import { type RunluvEvent } from "@/data/events";
import { formatDateLong } from "@/lib/formatDate";
import { ACCENT } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

/**
 * El hero es el único lugar donde se declaran los hechos de la carrera. Antes
 * fecha, sede y categorías se repetían en la franja de cuenta regresiva y otra
 * vez en un panel de cuatro columnas debajo: tres bandas horizontales seguidas
 * diciendo lo mismo, que es de dónde venía la sensación de saturación.
 *
 * Por eso también absorbe los lugares restantes: el dato existía dos veces
 * (panel y barra lateral) y en ninguna de las dos estaba junto al botón, que es
 * el único momento en que cambia una decisión.
 */
export function EventHero({ event, seasonLabel }: { event: RunluvEvent; seasonLabel?: string }) {
  return (
    <div className="stay-dark relative h-[72vh] min-h-[560px] overflow-hidden">
      {event.imageUrl && (
        <img
          src={event.imageUrl}
          width={1200}
          height={700}
          alt={event.name}
          className="absolute inset-0 h-full w-full object-cover object-center"
          style={{ filter: "grayscale(100%)", outline: "1px solid rgba(255,255,255,0.1)" }}
        />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black via-black/60 to-black/20" />
      <div className="absolute inset-0 bg-linear-to-r from-black/40 to-transparent" />

      {/* Back link */}
      <div className="absolute top-0 left-0 right-0 pt-28 px-6">
        <PageLink
          to="/eventos"
          className="inline-flex items-center gap-2 rl-label text-white/60 hover:text-white transition-colors duration-150"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Todos los eventos
        </PageLink>
      </div>

      {/* Event info */}
      <div className="absolute bottom-0 left-0 right-0 px-6 pb-10 md:px-12">
        <div className="hero-rise">
          {event.featured && (
            <span
              className="inline-block mb-3 rl-label text-black px-2.5 py-1"
              style={{ background: ACCENT }}
            >
              Destacado
            </span>
          )}
          <h1
            className="rl-display-page font-normal tracking-wide text-white uppercase text-balance"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {event.name}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70">
            <span className="flex items-center gap-2">
              <Calendar size={14} aria-hidden="true" />
              {formatDateLong(event.date, event.endDate)}
            </span>
            <span className="flex items-center gap-2">
              <MapPin size={14} aria-hidden="true" />
              {event.venue}, {event.city}
            </span>
            {seasonLabel && (
              <span className="flex items-center gap-2">
                <Flag size={14} aria-hidden="true" />
                {seasonLabel}
              </span>
            )}
          </div>
          {/* Category pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {event.categories.map((cat) => (
              <span key={cat} className="rl-label text-white/80 border border-white/25 px-2.5 py-1">
                {cat}
              </span>
            ))}
          </div>

          {/* Una sola acción. La segunda ("Más información") mandaba al ancla que
              el propio scroll alcanza, así que sólo le disputaba la mirada al CTA. */}
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            {event.soldOut ? (
              <span className="inline-flex items-center justify-center border border-white/25 bg-white/8 px-8 py-4 rl-label text-white/70">
                Agotado
              </span>
            ) : (
              <a
                href="#registro"
                className="inline-flex items-center justify-center px-8 py-4 rl-label text-black transition-[transform,filter] duration-160 ease-out-strong hover:brightness-95 active:scale-[0.96]"
                style={{ background: ACCENT, boxShadow: "0 0 40px rgba(212,255,0,0.2)" }}
              >
                Inscríbete
              </a>
            )}
            {event.spotsLeft !== undefined && !event.soldOut && (
              <span className="text-sm text-white/70">
                Quedan <span className="font-bold tabular-nums text-white">{event.spotsLeft}</span>{" "}
                lugares
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
