/**
 * Eventos: lectura pública desde Supabase y escritura desde /admin.
 *
 * La tabla `events` es la fuente de verdad. El array de `data/events.ts` quedó
 * como respaldo: si la base no responde (sin env vars, proyecto pausado, red
 * caída), el sitio público sigue mostrando la temporada en vez de una página
 * vacía. El panel de admin NO usa ese respaldo — ahí un dato falso sería peor
 * que un error, porque invita a "editar" filas que no existen.
 */
import { getSupabase } from "./supabase";
import { DbError, requireClient, translateDbError } from "./db";
import {
  upcomingEvents as fallbackEvents,
  seasonPass as fallbackSeasonPass,
  type PriceTier,
  type RunluvEvent,
  type ScheduleDay,
} from "@/data/events";

export const SEASON_PASS_ID = "pase-temporada-2026";

export type EventKind = "race" | "season_pass";

/** Fila tal como vive en Postgres. snake_case, nulls en vez de undefined. */
export interface EventRow {
  id: string;
  kind: EventKind;
  name: string;
  city: string;
  venue: string;
  address: string | null;
  date: string;
  end_date: string | null;
  country: string;
  categories: string[];
  prices: PriceTier[] | null;
  currency: string;
  image_url: string | null;
  tagline: string | null;
  about: string | null;
  description: string[] | null;
  schedule: ScheduleDay[] | null;
  spots_left: number | null;
  sold_out: boolean;
  featured: boolean;
  maps_url: string | null;
  updated_at?: string;
}

const COLUMNS =
  "id, kind, name, city, venue, address, date, end_date, country, categories, prices, currency, image_url, tagline, about, description, schedule, spots_left, sold_out, featured, maps_url, updated_at";

/**
 * `registrationUrl` no se guarda: es función del id, y tenerlo en la base sería
 * una segunda fuente de verdad que se desincroniza en cuanto alguien renombre
 * una ruta.
 */
function registrationUrl(row: Pick<EventRow, "id" | "kind">): string {
  return row.kind === "season_pass" ? "/checkout" : `/eventos/${row.id}`;
}

export function rowToEvent(row: EventRow): RunluvEvent {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    venue: row.venue,
    address: row.address ?? undefined,
    date: row.date,
    endDate: row.end_date ?? undefined,
    country: row.country,
    categories: row.categories ?? [],
    registrationUrl: registrationUrl(row),
    imageUrl: row.image_url ?? undefined,
    soldOut: row.sold_out,
    featured: row.featured,
    about: row.about ?? undefined,
    tagline: row.tagline ?? undefined,
    description: row.description ?? undefined,
    spotsLeft: row.spots_left ?? undefined,
    currency: row.currency,
    prices: row.prices ?? undefined,
    schedule: row.schedule ?? undefined,
  };
}

export function eventToRow(event: RunluvEvent, kind: EventKind = "race"): EventRow {
  return {
    id: event.id,
    kind,
    name: event.name,
    city: event.city,
    venue: event.venue,
    address: event.address ?? null,
    date: event.date,
    end_date: event.endDate ?? null,
    country: event.country,
    categories: event.categories,
    prices: event.prices ?? [],
    currency: event.currency ?? "MXN",
    image_url: event.imageUrl ?? null,
    tagline: event.tagline ?? null,
    about: event.about ?? null,
    description: event.description ?? null,
    schedule: event.schedule ?? null,
    spots_left: event.spotsLeft ?? null,
    sold_out: event.soldOut ?? false,
    featured: event.featured ?? false,
    maps_url: event.mapsUrl ?? null,
  };
}

function warnFallback(scope: string, detail: unknown) {
  console.warn(`[events] ${scope}: la base no respondió, usando el catálogo de respaldo.`, detail);
}

// ── Lectura pública ─────────────────────────────────────────────────────────

/** Las paradas del calendario, en orden cronológico. Nunca lanza. */
export async function getEvents(): Promise<RunluvEvent[]> {
  const supabase = await getSupabase();
  if (!supabase) return fallbackEvents;

  const { data, error } = await supabase
    .from("events")
    .select(COLUMNS)
    .eq("kind", "race")
    .order("date", { ascending: true });

  if (error || !data) {
    warnFallback("getEvents", error);
    return fallbackEvents;
  }
  // Una tabla vacía es un estado legítimo (temporada aún sin cargar), pero
  // dejaría el home sin nada que mostrar. El respaldo es menos malo.
  if (data.length === 0) return fallbackEvents;

  return (data as unknown as EventRow[]).map(rowToEvent);
}

/** Un evento por id, sea carrera o pase de temporada. `null` si no existe. */
export async function getEvent(id: string): Promise<RunluvEvent | null> {
  const supabase = await getSupabase();
  if (!supabase) return findInFallback(id);

  const { data, error } = await supabase.from("events").select(COLUMNS).eq("id", id).maybeSingle();

  if (error) {
    warnFallback("getEvent", error);
    return findInFallback(id);
  }
  return data ? rowToEvent(data as unknown as EventRow) : null;
}

/**
 * La próxima parada. Opera sobre la lista que ya trajo el loader en vez de
 * consultar por su cuenta: así el hero y las tarjetas del home no pueden
 * discrepar por dos lecturas separadas.
 */
export function nextEvent(events: RunluvEvent[], now = new Date()): RunluvEvent {
  const today = now.toISOString().slice(0, 10);
  return events.find((e) => e.date >= today) ?? events[events.length - 1];
}

/** Las 5 paradas para el pasaporte del dashboard. */
export function seasonCircuits(events: RunluvEvent[]) {
  return events.map((e) => ({ id: e.id, city: e.city, venue: e.venue, date: e.date }));
}

export async function getSeasonPass(): Promise<RunluvEvent> {
  return (await getEvent(SEASON_PASS_ID)) ?? fallbackSeasonPass;
}

function findInFallback(id: string): RunluvEvent | null {
  if (id === fallbackSeasonPass.id) return fallbackSeasonPass;
  return fallbackEvents.find((e) => e.id === id) ?? null;
}

// ── Escritura (solo admin; el RLS es quien de verdad decide) ────────────────

/** La FK que rebota aquí es siempre la de `orders`: el mensaje puede ser preciso. */
function writeError(error: { code?: string; message: string }): DbError {
  if (error.code === "23503") {
    return new DbError("No se puede eliminar: el evento ya tiene inscripciones.");
  }
  return translateDbError(error);
}

/**
 * Catálogo completo para el panel, pase incluido. A diferencia de `getEvents`,
 * aquí un fallo se propaga: el admin necesita saber que está viendo la base.
 */
export async function listEventsForAdmin(): Promise<RunluvEvent[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("events")
    .select(COLUMNS)
    .order("kind", { ascending: true })
    .order("date", { ascending: true });

  if (error) throw writeError(error);
  return (data as unknown as EventRow[]).map(rowToEvent);
}

/** Crea o reemplaza un evento. El id es el slug de la URL, así que es estable. */
export async function saveEvent(event: RunluvEvent, kind: EventKind = "race"): Promise<void> {
  const supabase = await requireClient();
  const row = eventToRow(event, kind);
  // `featured` se gobierna con setFeaturedEvent() para no pelear con el índice
  // único parcial: guardar aquí un true suelto podría chocar con el destacado
  // actual y hacer fallar todo el guardado.
  const { featured: _featured, ...writable } = row;
  const { error } = await supabase.from("events").upsert(writable, { onConflict: "id" });
  if (error) throw writeError(error);
}

export async function deleteEvent(id: string): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) throw writeError(error);
}

/** Destacar es excluyente: la RPC quita el anterior y pone este en una sola transacción. */
export async function setFeaturedEvent(id: string): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.rpc("set_featured_event", { p_id: id });
  if (error) throw writeError(error);
}

export async function updateEventFlags(
  id: string,
  patch: { soldOut?: boolean; spotsLeft?: number | null },
): Promise<void> {
  const supabase = await requireClient();
  const row: Record<string, unknown> = {};
  if (patch.soldOut !== undefined) row.sold_out = patch.soldOut;
  if (patch.spotsLeft !== undefined) row.spots_left = patch.spotsLeft;
  if (Object.keys(row).length === 0) return;

  const { error } = await supabase.from("events").update(row).eq("id", id);
  if (error) throw writeError(error);
}

// ── Imágenes ────────────────────────────────────────────────────────────────

const IMAGE_BUCKET = "event-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png", "image/avif"];

/**
 * Sube la foto del evento y devuelve su URL pública.
 *
 * El nombre lleva un sufijo de tiempo porque el bucket es público y por tanto
 * cacheado por el CDN: reusar `puebla-2026.webp` dejaría la imagen vieja
 * servida durante horas después de reemplazarla.
 */
export async function uploadEventImage(eventId: string, file: File): Promise<string> {
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new DbError("Formato no permitido. Usa WebP, JPG, PNG o AVIF.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new DbError(
      `La imagen pesa ${(file.size / 1024 / 1024).toFixed(1)} MB. El máximo es 5 MB.`,
    );
  }

  const supabase = await requireClient();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "webp";
  const slug = eventId || "evento";
  const path = `${slug}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new DbError(`No se pudo subir la imagen: ${error.message}`);

  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
