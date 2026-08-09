import { type RunluvEvent } from "@/data/events";
import { formatSeasonName, formatYearRange, SEASON_YEAR_RANGE } from "@/data/season";

/**
 * La etiqueta de temporada ("Temporada 2027–2028") se deriva de las fechas que ya
 * trae el calendario, porque el admin puede mover un evento desde /admin y las
 * constantes de packages/content no se enteran: eran una segunda fuente de verdad
 * que quedaba desfasada en silencio.
 *
 * Es un helper puro a propósito: todas las rutas que muestran la etiqueta ya cargan
 * los eventos en su loader, así que consultar la base otra vez sumaría latencia y
 * podría discrepar de la lista que se está renderizando. Mismo criterio que
 * nextEvent() / seasonCircuits() en lib/events.ts.
 *
 * Falla abierta: sin fechas legibles devuelve las constantes de respaldo. Ojo, eso
 * incluye el caso de una tabla `events` vacía, porque getEvents() ya cae al catálogo
 * estático — la etiqueta seguirá diciendo la temporada hardcodeada. Es lo deseado,
 * no un bug.
 */
type SeasonDated = Pick<RunluvEvent, "date" | "endDate">;

// endDate cuenta además de date porque una parada puede cruzar el fin de año.
function seasonYears(events: SeasonDated[]): number[] {
  return events
    .flatMap((event) => [event.date, event.endDate])
    .map((date) => Number(String(date ?? "").slice(0, 4)))
    .filter((year) => Number.isFinite(year) && year >= 1900);
}

export function seasonYearRange(events: SeasonDated[]): string {
  const years = seasonYears(events);
  if (years.length === 0) return SEASON_YEAR_RANGE;
  return formatYearRange(Math.min(...years), Math.max(...years));
}

export function seasonName(events: SeasonDated[]): string {
  // Sin años válidos, seasonYearRange ya devuelve el respaldo, así que esto
  // coincide exactamente con SEASON_NAME sin una segunda rama.
  return formatSeasonName(seasonYearRange(events));
}
