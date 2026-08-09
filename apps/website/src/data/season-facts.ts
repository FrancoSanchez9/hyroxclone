/**
 * Fuente de verdad de las cifras de la temporada.
 *
 * Existe porque el mismo hecho estaba escrito a mano en cuatro lugares con
 * cuatro valores distintos ("modalidades": 3, 6, 4 y 5 según el archivo) y las
 * "5 paradas" aparecían hardcodeadas hasta dentro del copy visible, con un
 * `|| 5` de respaldo a la vista del usuario. Cualquier componente que necesite
 * contar paradas o modalidades importa de aquí; nadie vuelve a teclear el
 * número.
 *
 * IMPORTANTE — este módulo no importa nada a propósito. `routes/__root.tsx` lo
 * consume y su head se evalúa en cada request de cada ruta; además Rolldown ya
 * partió una vez este archivo y `packages/content` en chunks mutuamente
 * dependientes y tumbó el build en producción. Sin imports no hay ciclo posible
 * ni trabajo en el camino crítico del SSR.
 *
 * Cuando SÍ hay datos reales a la mano (el loader ya trajo los eventos de
 * Supabase, o `ranking.tsx` ya tiene `totalStops`), usá los helpers
 * `countSeasonStops` / `countRaceFormats`: derivan del dato vivo y sólo caen a
 * estas constantes cuando la base no respondió. La constante es el respaldo,
 * no la autoridad.
 */

// ── Paradas ─────────────────────────────────────────────────────────────────

/**
 * Paradas de la temporada: cuatro clasificatorias (Puebla, Guadalajara, León,
 * Monterrey) más la Gran Final en el Autódromo Hermanos Rodríguez. Coincide con
 * las cinco fechas de `SEASON_EVENT_DATES` y con las cinco entradas de
 * `data/events.ts`, que son el catálogo de respaldo del sitio.
 */
export const SEASON_STOPS = 5;

/** Sedes que reparten puntos rumbo a la final. */
export const QUALIFYING_STOPS = 4;

/** Gran Final: CDMX, y sólo CDMX. */
export const GRAND_FINAL_STOPS = 1;

/** Ciudades distintas de la temporada — una por parada, sin repetir sede. */
export const SEASON_CITIES = SEASON_STOPS;

// ── Modalidades ─────────────────────────────────────────────────────────────

/**
 * Modalidades abiertas en TODAS las paradas. Son formatos de carrera, no
 * categorías: "Doubles", "Teams" o los rangos de edad son categorías DENTRO de
 * una modalidad y viven en `sections/eventos/registration/shared.ts`. Contarlas
 * como modalidades es de donde salía el 6.
 */
export const RACE_FORMATS = ["La Última Vuelta", "Cada Paso Cuenta", "5K", "10K"] as const;

/**
 * Modalidad exclusiva de la Gran Final: sólo el evento de CDMX la lista en sus
 * `categories`, y `shared.ts` le da categorías propias (Femenil / Varonil).
 */
export const FINAL_ONLY_RACE_FORMATS = ["LUV Pro"] as const;

export type RaceFormat = (typeof RACE_FORMATS)[number] | (typeof FINAL_ONLY_RACE_FORMATS)[number];

/** 4 — lo que puede elegir un corredor en cualquier parada de la temporada. */
export const RACE_FORMAT_COUNT = RACE_FORMATS.length;

/** 5 — el catálogo completo, contando LUV Pro que sólo corre en la Gran Final. */
export const RACE_FORMAT_COUNT_TOTAL = RACE_FORMATS.length + FINAL_ONLY_RACE_FORMATS.length;

/**
 * La cifra para copy de portada y metadatos. Se usa la de "en cualquier parada"
 * porque es la promesa que el sitio puede cumplir en las cinco sedes; anunciar
 * 5 obligaría a aclarar en cada aparición que una es sólo para la final.
 */
export const RACE_FORMAT_COUNT_HEADLINE = RACE_FORMAT_COUNT;

/** Enumeración lista para prosa: "La Última Vuelta, Cada Paso Cuenta, 5K y 10K". */
export const RACE_FORMATS_SENTENCE = `${RACE_FORMATS.slice(0, -1).join(", ")} y ${RACE_FORMATS[RACE_FORMATS.length - 1]}`;

// ── Derivación del dato vivo ────────────────────────────────────────────────

/** Lo mínimo que necesitan los helpers; evita importar el tipo `RunluvEvent`. */
interface StopLike {
  id: string;
  categories?: readonly string[];
}

/**
 * Paradas reales según lo que trajo la base. El pase de temporada se excluye:
 * está modelado como evento para que el checkout funcione sin cambios, pero no
 * es una parada del calendario.
 */
export function countSeasonStops(events: readonly StopLike[] | null | undefined): number {
  if (!events || events.length === 0) return SEASON_STOPS;
  return events.filter((e) => !e.id.startsWith("pase-temporada")).length;
}

/**
 * Modalidades realmente ofertadas por el calendario cargado. Devuelve el
 * catálogo completo (LUV Pro incluida si algún evento la lista), no el
 * subconjunto común a todas las paradas.
 */
export function countRaceFormats(events: readonly StopLike[] | null | undefined): number {
  if (!events || events.length === 0) return RACE_FORMAT_COUNT_TOTAL;
  const formats = new Set<string>();
  for (const event of events) {
    for (const category of event.categories ?? []) formats.add(category);
  }
  return formats.size === 0 ? RACE_FORMAT_COUNT_TOTAL : formats.size;
}

/** "5 paradas" / "1 parada", sin que quien lo llame tenga que pensar el plural. */
export function stopsLabel(stops: number = SEASON_STOPS): string {
  return `${stops} ${stops === 1 ? "parada" : "paradas"}`;
}
