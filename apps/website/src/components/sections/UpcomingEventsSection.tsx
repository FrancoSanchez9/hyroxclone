import { type RunluvEvent } from "@/data/events";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/Card";
import { AnimatedTitle } from "@/components/ui/AnimatedTitle";
import { Reveal } from "@/components/ui/Reveal";
import { MapPin, Calendar, ArrowRight } from "lucide-react";
import { ACCENT } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";
import { formatDateRangeShort } from "@/lib/formatDate";

/**
 * "Agotado", una sola vez y en español. Antes convivían "SOLD OUT", "Sold Out" y
 * "Sold Out": tres capitalizaciones del mismo estado, en inglés, en un sitio en
 * español mexicano.
 */
const SOLD_OUT_LABEL = "Agotado";

function FeaturedEventCard({ event }: { event: RunluvEvent }) {
  return (
    <div className="stay-dark relative w-full overflow-hidden rounded-lg border border-white/10 transition-[transform,box-shadow] duration-220 ease-out-strong hover:-translate-y-1 hover:shadow-[0_24px_60px_rgb(var(--color-rl-accent-rgb)/0.16)]">
      {event.imageUrl && (
        <img
          src={event.imageUrl}
          width={1200}
          height={700}
          alt={event.name}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
          style={{ outline: "1px solid rgba(255,255,255,0.1)" }}
        />
      )}
      <div className="absolute inset-0 bg-linear-to-br from-black/90 via-black/80 to-black/70" />
      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />

      <div className="relative z-10 flex flex-col gap-6 p-8 md:p-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <Badge variant="accent" className="tracking-widest">
            DESTACADO
          </Badge>
          {event.soldOut && (
            <Badge variant="dark" className="border border-white/20 uppercase tracking-widest">
              {SOLD_OUT_LABEL}
            </Badge>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <h3
            className="font-display text-4xl md:text-6xl text-white leading-none uppercase tracking-wide"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            {event.name}
          </h3>

          <div className="flex flex-col gap-2 mt-2">
            <div className="flex items-center gap-2 text-rl-accent-ink">
              <Calendar className="w-4 h-4 shrink-0" />
              <span className="text-sm font-semibold tracking-wider">
                {formatDateRangeShort(event.date, event.endDate)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-white/60">
              <MapPin className="w-4 h-4 shrink-0" />
              <span className="text-sm">
                {event.venue} — {event.city}, {event.country}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {event.categories.map((cat) => (
            <Badge key={cat} variant="outline" className="border-white/20 text-xs text-white/60">
              {cat}
            </Badge>
          ))}
        </div>

        <div className="mt-2 flex flex-col gap-3">
          {event.spotsLeft !== undefined && event.spotsLeft < 20 && (
            <div className="flex items-center gap-1.5">
              <div className="h-1.5 w-1.5 bg-white rounded-full animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                Solo {event.spotsLeft} lugares
              </span>
            </div>
          )}
          {event.soldOut ? (
            <Button size="lg" variant="outline" disabled className="cursor-not-allowed opacity-60">
              {SOLD_OUT_LABEL}
            </Button>
          ) : (
            <PageLink
              to={event.registrationUrl}
              className="btn-sheen inline-flex items-center justify-center h-12 px-8 text-sm font-bold uppercase tracking-widest text-black hover:brightness-95 transition-[transform,filter] duration-[160ms] ease-out-strong active:scale-[0.96]"
              style={{ background: ACCENT }}
            >
              ¡Inscríbete ahora!
            </PageLink>
          )}
        </div>
      </div>
    </div>
  );
}

function EventCard({ event }: { event: RunluvEvent }) {
  return (
    <div className="group h-full transition-[transform,box-shadow] duration-220 ease-out-strong hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(0,0,0,0.5),0_0_32px_rgb(var(--color-rl-accent-rgb)/0.08)]">
      <Card hover className="flex flex-col h-full overflow-hidden">
        {event.imageUrl && (
          <div className="relative h-36 overflow-hidden">
            <img
              src={event.imageUrl}
              width={1200}
              height={700}
              alt={event.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
              style={{
                outline: "1px solid color-mix(in srgb, var(--color-white) 10%, transparent)",
              }}
            />
            <div className="absolute inset-0 bg-linear-to-b from-transparent to-black/70" />
          </div>
        )}
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 text-rl-accent-ink mb-1">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span className="text-xs font-bold tracking-widest">
              {formatDateRangeShort(event.date, event.endDate)}
            </span>
          </div>
          <h4
            // `line-clamp-2` puede cortar el nombre de la carrera: el título completo
            // queda disponible al pasar el cursor.
            title={event.name}
            className="font-display text-xl text-white leading-none uppercase tracking-wide line-clamp-2"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            {event.name}
          </h4>
        </CardHeader>

        <CardContent className="flex-1 pt-0">
          <div className="mb-4 flex items-start gap-2 text-white/60">
            <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="text-xs leading-relaxed">
              {event.venue}
              <br />
              {event.city}, {event.country}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {event.categories.map((cat) => (
              <Badge key={cat} variant="dark" className="px-2 py-0.5 text-xs">
                {cat}
              </Badge>
            ))}
          </div>
        </CardContent>

        <CardFooter className="pt-0 flex-col items-start gap-2">
          {event.spotsLeft !== undefined && event.spotsLeft < 20 && (
            <div className="flex items-center gap-1.5">
              <div className="h-1.5 w-1.5 bg-white rounded-full animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                Solo {event.spotsLeft} lugares
              </span>
            </div>
          )}
          {event.soldOut ? (
            <span className="text-xs font-semibold uppercase tracking-widest text-white/60">
              {SOLD_OUT_LABEL}
            </span>
          ) : (
            <PageLink
              to={event.registrationUrl}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rl-accent-ink hover:text-white transition-colors duration-150"
            >
              Inscríbete
              <ArrowRight className="w-3.5 h-3.5" />
            </PageLink>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

export function UpcomingEventsSection({ events }: { events: RunluvEvent[] }) {
  const featuredEvent = events.find((e) => e.featured);
  const remainingEvents = events.filter((e) => !e.featured);

  return (
    <section
      className="relative w-full overflow-hidden py-20 md:py-28"
      style={{ background: "var(--color-rl-surface-subtle)" }}
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 md:mb-16">
          <AnimatedTitle
            text="PRÓXIMAS CARRERAS"
            accent={["CARRERAS"]}
            className="text-5xl md:text-7xl text-white mb-3 text-balance"
          />
          <p className="text-white/60 text-base md:text-lg">
            Encuentra tu carrera runluv® más cercana
          </p>
        </div>

        {featuredEvent && (
          <Reveal className="mb-10">
            <FeaturedEventCard event={featuredEvent} />
          </Reveal>
        )}

        {remainingEvents.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
            {remainingEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}

        <div className="flex justify-center">
          <PageLink
            to="/eventos"
            className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-white/60 hover:text-rl-accent-ink transition-colors duration-200 border-b border-transparent hover:border-rl-accent-ink pb-0.5"
          >
            Ver todas las carreras
            <ArrowRight className="w-4 h-4" />
          </PageLink>
        </div>
      </div>
    </section>
  );
}
