// Este archivo es el RESPALDO, no la fuente de verdad: las fechas reales viven en la
// tabla `events` y el admin las mueve desde el panel. Sirve para el catálogo estático
// (data/events.ts), para Remotion (que no habla con la base) y para cuando Supabase no
// responde. La etiqueta que ve el usuario en la web se deriva de los eventos cargados
// (apps/website/src/lib/season.ts) y solo cae aquí si no hay fechas legibles.
export const SEASON_EVENT_DATES = {
  puebla: "2027-09-12",
  guadalajara: "2027-10-10",
  leon: "2027-11-07",
  monterrey: "2027-11-28",
  cdmx: "2028-02-13",
} as const;

const seasonYears = Object.values(SEASON_EVENT_DATES).map((date) => Number(date.slice(0, 4)));

/**
 * El formato del rango vive aquí y no en quien lo consume: si la redacción se
 * escribiera también del lado de la web, habríamos cambiado una duplicación de
 * fechas por una duplicación de texto. El guion es un en dash (U+2013).
 */
export function formatYearRange(startYear: number, endYear: number): string {
  return startYear === endYear ? String(startYear) : `${startYear}–${endYear}`;
}

export function formatSeasonName(yearRange: string): string {
  return `Temporada ${yearRange}`;
}

export const SEASON_START_YEAR = Math.min(...seasonYears);
export const SEASON_END_YEAR = Math.max(...seasonYears);
export const SEASON_YEAR_RANGE = formatYearRange(SEASON_START_YEAR, SEASON_END_YEAR);
export const SEASON_NAME = formatSeasonName(SEASON_YEAR_RANGE);
