/**
 * Único formateador de fechas del sitio.
 *
 * Antes había cuatro tuberías con tres zonas horarias distintas (`en-US` en hora
 * local, `es-MX` en `America/Mexico_City`, `es-MX` en UTC y un array de meses a
 * mano), así que la misma carrera podía anunciarse con dos fechas distintas en dos
 * pantallas. Todo pasa por aquí: un solo locale (es-MX) y una sola zona horaria
 * (America/Mexico_City, que es donde ocurren las carreras).
 */

const LOCALE = "es-MX";
const TIME_ZONE = "America/Mexico_City";

/**
 * Las fechas del catálogo son días naturales (`YYYY-MM-DD`), sin hora. Se anclan a
 * mediodía UTC: cualquier desfase de zona razonable las deja dentro del mismo día,
 * así que ninguna carrera se corre 24 horas al formatearse.
 */
function parseDay(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00Z`);
}

const dayNumeric = new Intl.DateTimeFormat(LOCALE, { day: "numeric", timeZone: TIME_ZONE });
const dayPadded = new Intl.DateTimeFormat(LOCALE, { day: "2-digit", timeZone: TIME_ZONE });
const monthLong = new Intl.DateTimeFormat(LOCALE, { month: "long", timeZone: TIME_ZONE });
const monthShort = new Intl.DateTimeFormat(LOCALE, { month: "short", timeZone: TIME_ZONE });
const yearNumeric = new Intl.DateTimeFormat(LOCALE, { year: "numeric", timeZone: TIME_ZONE });

/** es-MX escribe los meses en minúscula; el copy del sitio los usa capitalizados. */
function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** "dic." / "sept." → "DIC" / "SEPT": versalitas sin punto para las etiquetas. */
function shortMonthLabel(date: Date): string {
  return monthShort.format(date).replace(/\./g, "").toUpperCase();
}

/** "7 de Diciembre 2026" · "7–8 de Diciembre 2026" · "30 Noviembre – 1 Diciembre 2026" */
export function formatDateLong(dateStr: string, endDateStr?: string): string {
  const start = parseDay(dateStr);
  const startDay = dayNumeric.format(start);
  const startMonth = capitalize(monthLong.format(start));
  const year = yearNumeric.format(start);

  if (!endDateStr || endDateStr === dateStr) return `${startDay} de ${startMonth} ${year}`;

  const end = parseDay(endDateStr);
  const endDay = dayNumeric.format(end);
  const endMonth = capitalize(monthLong.format(end));

  if (startMonth === endMonth) return `${startDay}–${endDay} de ${startMonth} ${year}`;
  return `${startDay} ${startMonth} – ${endDay} ${endMonth} ${year}`;
}

/** "07 DIC 2026" — versalitas compactas para franjas y etiquetas. */
export function formatDateShort(dateStr: string): string {
  const date = parseDay(dateStr);
  return `${dayPadded.format(date)} ${shortMonthLabel(date)} ${yearNumeric.format(date)}`;
}

/** "07 — 08 DIC 2026" · "30 NOV — 01 DIC 2026" */
export function formatDateRangeShort(dateStr: string, endDateStr?: string): string {
  const start = parseDay(dateStr);
  const startDay = dayPadded.format(start);
  const startMonth = shortMonthLabel(start);
  const year = yearNumeric.format(start);

  if (!endDateStr || endDateStr === dateStr) return `${startDay} ${startMonth} ${year}`;

  const end = parseDay(endDateStr);
  const endDay = dayPadded.format(end);
  const endMonth = shortMonthLabel(end);

  if (startMonth === endMonth) return `${startDay} — ${endDay} ${endMonth} ${year}`;
  return `${startDay} ${startMonth} — ${endDay} ${endMonth} ${year}`;
}

/**
 * Desfase real de la zona respecto a UTC en un instante dado. Se calcula con Intl
 * en vez de con una constante para que el día que la Ciudad de México vuelva a
 * tener horario de verano la cuenta regresiva no se desvíe una hora.
 */
function zoneOffsetMs(utcMs: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));

  const read = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");

  const asUtc = Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
    read("second"),
  );
  return asUtc - utcMs;
}

/**
 * Instante (epoch ms) del arranque del día del evento en hora de la Ciudad de
 * México. La cuenta regresiva debe medir contra la hora local de la carrera, no
 * contra la del navegador de quien mira.
 */
export function eventStartMs(dateStr: string): number {
  const naive = Date.parse(`${dateStr}T00:00:00Z`);
  return naive - zoneOffsetMs(naive);
}
