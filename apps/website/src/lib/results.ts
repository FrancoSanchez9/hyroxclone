/**
 * Resultados oficiales: lectura pública e importación desde el panel.
 *
 * Cada modalidad de runluv se gana distinto, así que "la marca" no es una sola
 * cosa. Todo lo que depende de eso — qué columna ordena, cómo se formatea, qué
 * encabezado se muestra — sale de `MODALITY`, para que agregar una modalidad
 * sea tocar un objeto y no cazar condicionales por toda la app.
 */
import { requireClient, translateDbError } from "./db";
import { getSupabase } from "./supabase";

export type Metric = "time" | "laps" | "distance";
export type ResultStatus = "finished" | "dnf" | "dns" | "dq";
export type ResultFormat = "individual" | "doubles" | "team" | "corporate";

export const STATUS_LABEL: Record<ResultStatus, string> = {
  finished: "Finalizó",
  dnf: "No terminó",
  dns: "No arrancó",
  dq: "Descalificado",
};

interface ModalitySpec {
  metric: Metric;
  /** Encabezado de la columna de marca en la tabla pública. */
  column: string;
  /** Cómo se decide quién va primero cuando el CSV no trae posición. */
  betterIsHigher: boolean;
}

const MODALITY: Record<string, ModalitySpec> = {
  "La Última Vuelta": { metric: "laps", column: "Vueltas", betterIsHigher: true },
  "Cada Paso Cuenta": { metric: "distance", column: "Distancia", betterIsHigher: true },
};

const DEFAULT_MODALITY: ModalitySpec = { metric: "time", column: "Tiempo", betterIsHigher: false };

/** 5K, 10K y cualquier división nueva se comportan como carrera por tiempo. */
export function modalityOf(division: string): ModalitySpec {
  return MODALITY[division] ?? DEFAULT_MODALITY;
}

export interface RaceResult {
  id: string;
  eventId: string;
  division: string;
  category: string | null;
  format: ResultFormat;
  rank: number | null;
  bib: number | null;
  firstName: string | null;
  lastName: string | null;
  teamName: string | null;
  gender: "F" | "M" | "X" | null;
  ageGroup: string | null;
  club: string | null;
  nationality: string | null;
  totalSeconds: number | null;
  laps: number | null;
  distanceM: number | null;
  status: ResultStatus;
  eliminatedLap: number | null;
  splits: { lap: number; seconds: number }[] | null;
  notes: string | null;
}

/** Cómo se muestra el nombre: en equipos manda el nombre del equipo. */
export function displayName(r: Pick<RaceResult, "firstName" | "lastName" | "teamName">): string {
  if (r.teamName) return r.teamName;
  return [r.firstName, r.lastName].filter(Boolean).join(" ") || "—";
}

// ── Formato ─────────────────────────────────────────────────────────────────

export function formatTime(seconds: number | null): string {
  if (seconds === null) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function formatDistance(meters: number | null): string {
  if (meters === null) return "—";
  return `${(meters / 1000).toLocaleString("es-MX", { maximumFractionDigits: 2 })} km`;
}

/** La marca que aplica a esta división, ya formateada. */
export function formatMetric(result: RaceResult, division: string): string {
  if (result.status !== "finished") return STATUS_LABEL[result.status];
  switch (modalityOf(division).metric) {
    case "laps":
      return result.laps === null ? "—" : `${result.laps}`;
    case "distance":
      return formatDistance(result.distanceM);
    default:
      return formatTime(result.totalSeconds);
  }
}

// ── Lectura pública ─────────────────────────────────────────────────────────

interface ResultRow {
  id: string;
  event_id: string;
  division: string;
  category: string | null;
  format: ResultFormat;
  rank: number | null;
  bib: number | null;
  first_name: string | null;
  last_name: string | null;
  team_name: string | null;
  gender: "F" | "M" | "X" | null;
  age_group: string | null;
  club: string | null;
  nationality: string | null;
  total_seconds: number | null;
  laps: number | null;
  distance_m: number | null;
  status: ResultStatus;
  eliminated_lap: number | null;
  splits: { lap: number; seconds: number }[] | null;
  notes: string | null;
}

function toResult(r: ResultRow): RaceResult {
  return {
    id: r.id,
    eventId: r.event_id,
    division: r.division,
    category: r.category,
    format: r.format,
    rank: r.rank,
    bib: r.bib,
    firstName: r.first_name,
    lastName: r.last_name,
    teamName: r.team_name,
    gender: r.gender,
    ageGroup: r.age_group,
    club: r.club,
    nationality: r.nationality,
    totalSeconds: r.total_seconds,
    laps: r.laps,
    distanceM: r.distance_m,
    status: r.status,
    eliminatedLap: r.eliminated_lap,
    splits: r.splits,
    notes: r.notes,
  };
}

export interface ResultEvent {
  eventId: string;
  eventName: string;
  city: string;
  date: string;
  divisions: { division: string; entries: number }[];
}

/**
 * Qué eventos tienen resultados publicados, con sus divisiones. Nunca lanza:
 * un ranking vacío es un estado normal antes de la primera carrera.
 */
export async function getResultEvents(): Promise<ResultEvent[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("result_events")
    .select("event_id, event_name, city, date, division, entries")
    .order("date", { ascending: false });

  if (error || !data) {
    console.warn("[results] no se pudo leer el catálogo de resultados", error);
    return [];
  }

  const byEvent = new Map<string, ResultEvent>();
  for (const row of data as {
    event_id: string;
    event_name: string;
    city: string;
    date: string;
    division: string;
    entries: number;
  }[]) {
    const existing = byEvent.get(row.event_id);
    const entry = { division: row.division, entries: Number(row.entries) };
    if (existing) {
      existing.divisions.push(entry);
    } else {
      byEvent.set(row.event_id, {
        eventId: row.event_id,
        eventName: row.event_name,
        city: row.city,
        date: row.date,
        divisions: [entry],
      });
    }
  }
  return [...byEvent.values()];
}

export async function getResults(eventId: string, division: string): Promise<RaceResult[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("results")
    .select("*")
    .eq("event_id", eventId)
    .eq("division", division)
    // `nullsFirst: false` para que los DNF/DQ (sin posición) queden al final.
    .order("rank", { ascending: true, nullsFirst: false })
    .limit(5000);

  if (error || !data) {
    console.warn("[results] no se pudieron leer los resultados", error);
    return [];
  }
  return (data as ResultRow[]).map(toResult);
}

// ── Importación (admin) ─────────────────────────────────────────────────────

export interface ResultDraft {
  rank: number | null;
  bib: number | null;
  first_name: string | null;
  last_name: string | null;
  team_name: string | null;
  gender: string | null;
  category: string | null;
  age_group: string | null;
  club: string | null;
  nationality: string | null;
  format: ResultFormat;
  total_seconds: number | null;
  laps: number | null;
  distance_m: number | null;
  status: ResultStatus;
  eliminated_lap: number | null;
  notes: string | null;
}

export interface CsvIssue {
  line: number;
  message: string;
}

export interface ParsedCsv {
  headers: string[];
  rows: ResultDraft[];
  issues: CsvIssue[];
  /** Encabezados del archivo que no se reconocieron: se ignoran, pero se avisan. */
  ignored: string[];
}

/**
 * Parser de CSV mínimo pero correcto: respeta comillas dobles, comas dentro de
 * comillas y `""` como comilla escapada. Usar `split(",")` rompe con cualquier
 * nombre que traiga coma, que en una lista de finishers pasa siempre.
 */
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  // \r\n y \r (Excel en Windows y Mac viejo) se normalizan antes de recorrer.
  const src = text.replace(/\r\n?/g, "\n");

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

/** Quita acentos y signos para que "Posición", "posicion" y "POSICION" empaten. */
function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

/** Sinónimos aceptados por columna. El cronometraje de cada proveedor nombra distinto. */
const ALIASES: Record<string, string[]> = {
  rank: ["rank", "pos", "posicion", "lugar", "place"],
  bib: ["bib", "dorsal", "numero", "num", "no"],
  first_name: ["first_name", "nombre", "nombres"],
  last_name: ["last_name", "apellido", "apellidos"],
  full_name: ["full_name", "nombre_completo", "corredor", "atleta", "participante"],
  team_name: ["team_name", "equipo", "team"],
  gender: ["gender", "genero", "sexo", "rama"],
  category: ["category", "categoria"],
  age_group: ["age_group", "grupo_edad", "rango_edad", "edad"],
  club: ["club", "gimnasio", "box"],
  nationality: ["nationality", "nacionalidad", "pais"],
  format: ["format", "formato", "modalidad_equipo"],
  time: ["time", "tiempo", "tiempo_chip", "chip", "tiempo_oficial", "marca"],
  laps: ["laps", "vueltas"],
  distance_km: ["distance_km", "distancia_km", "km", "kilometros"],
  distance_m: ["distance_m", "distancia_m", "metros"],
  distance: ["distance", "distancia"],
  status: ["status", "estado", "resultado"],
  eliminated_lap: ["eliminated_lap", "vuelta_eliminacion", "eliminado_en"],
  notes: ["notes", "notas", "observaciones"],
};

function buildHeaderMap(headers: string[]): { map: Record<string, number>; ignored: string[] } {
  const map: Record<string, number> = {};
  const ignored: string[] = [];

  headers.forEach((raw, index) => {
    const norm = normalizeHeader(raw);
    const field = Object.keys(ALIASES).find((key) => ALIASES[key].includes(norm));
    if (field && map[field] === undefined) map[field] = index;
    else if (!field) ignored.push(raw.trim());
  });

  return { map, ignored };
}

/** "55:39" = 55 min 39 s · "1:02:33" = 1 h 2 min 33 s. */
export function parseTimeToSeconds(value: string): number | null {
  const clean = value.trim();
  if (!clean) return null;
  const parts = clean.split(":").map((p) => Number(p.replace(",", ".")));
  if (parts.some((n) => Number.isNaN(n))) return null;
  if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
  if (parts.length === 1) return Math.round(parts[0]);
  return null;
}

const STATUS_ALIASES: Record<string, ResultStatus> = {
  finished: "finished",
  finalizo: "finished",
  ok: "finished",
  dnf: "dnf",
  abandono: "dnf",
  no_termino: "dnf",
  dns: "dns",
  no_arranco: "dns",
  dq: "dq",
  descalificado: "dq",
};

const GENDER_ALIASES: Record<string, "F" | "M" | "X"> = {
  f: "F",
  femenil: "F",
  femenino: "F",
  mujer: "F",
  w: "F",
  m: "M",
  varonil: "M",
  masculino: "M",
  hombre: "M",
  h: "M",
  x: "X",
  mixto: "X",
  mixta: "X",
};

export function parseResultsCsv(text: string, division: string): ParsedCsv {
  const rows = parseCsvRows(text);
  if (rows.length === 0) {
    return {
      headers: [],
      rows: [],
      issues: [{ line: 0, message: "El archivo está vacío." }],
      ignored: [],
    };
  }

  const headers = rows[0];
  const { map, ignored } = buildHeaderMap(headers);
  const issues: CsvIssue[] = [];
  const drafts: ResultDraft[] = [];
  const metric = modalityOf(division).metric;

  const has = (field: string) => map[field] !== undefined;
  const cell = (row: string[], field: string) => (has(field) ? (row[map[field]] ?? "").trim() : "");

  if (!has("bib")) {
    issues.push({
      line: 1,
      message:
        "Falta la columna de dorsal. Sin ella no se puede evitar importar dos veces al mismo corredor.",
    });
  }
  if (!has("first_name") && !has("full_name") && !has("team_name")) {
    issues.push({ line: 1, message: "Falta el nombre del participante o del equipo." });
  }

  const seenBibs = new Set<number>();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const line = i + 1; // 1-indexado como lo ve el usuario en Excel

    let firstName = cell(row, "first_name") || null;
    let lastName = cell(row, "last_name") || null;
    const full = cell(row, "full_name");
    if (!firstName && full) {
      // "Ana María Torres Ruiz" → nombre: "Ana", apellidos: "María Torres Ruiz".
      // Imperfecto con nombres compuestos, pero se ve en la vista previa.
      const parts = full.split(/\s+/);
      firstName = parts[0] ?? null;
      lastName = parts.slice(1).join(" ") || null;
    }

    const bibRaw = cell(row, "bib");
    const bib = bibRaw ? Number(bibRaw) : null;
    if (bibRaw && Number.isNaN(bib)) {
      issues.push({ line, message: `Dorsal no numérico: "${bibRaw}".` });
    }
    if (bib !== null && !Number.isNaN(bib)) {
      if (seenBibs.has(bib)) {
        issues.push({ line, message: `Dorsal ${bib} repetido dentro del archivo.` });
      }
      seenBibs.add(bib);
    }

    const statusRaw = normalizeHeader(cell(row, "status"));
    const status = statusRaw ? (STATUS_ALIASES[statusRaw] ?? "finished") : "finished";
    if (statusRaw && !STATUS_ALIASES[statusRaw]) {
      issues.push({
        line,
        message: `Estado desconocido "${cell(row, "status")}"; se tomó como finalizado.`,
      });
    }

    const genderRaw = normalizeHeader(cell(row, "gender"));
    const gender = genderRaw ? (GENDER_ALIASES[genderRaw] ?? null) : null;

    // Marca: solo se lee la que aplica a la modalidad.
    let totalSeconds: number | null = null;
    let laps: number | null = null;
    let distanceM: number | null = null;

    if (metric === "time") {
      const raw = cell(row, "time");
      totalSeconds = raw ? parseTimeToSeconds(raw) : null;
      if (raw && totalSeconds === null) {
        issues.push({ line, message: `Tiempo no reconocido: "${raw}". Usa mm:ss o h:mm:ss.` });
      }
      if (!raw && status === "finished") {
        issues.push({ line, message: "Sin tiempo, pero marcado como finalizado." });
      }
    } else if (metric === "laps") {
      const raw = cell(row, "laps");
      laps = raw ? Number(raw) : null;
      if (raw && Number.isNaN(laps)) {
        issues.push({ line, message: `Vueltas no numéricas: "${raw}".` });
        laps = null;
      }
    } else {
      const km = cell(row, "distance_km");
      const m = cell(row, "distance_m");
      const plain = cell(row, "distance");
      if (km) distanceM = Math.round(Number(km) * 1000);
      else if (m) distanceM = Math.round(Number(m));
      else if (plain) {
        // Sin unidad explícita: un decimal o un número chico es kilómetros;
        // un entero grande, metros. La vista previa muestra el resultado, así
        // que un malentendido se ve antes de confirmar.
        const n = Number(plain.replace(",", "."));
        distanceM =
          plain.includes(".") || plain.includes(",") || n < 500
            ? Math.round(n * 1000)
            : Math.round(n);
      }
      if (distanceM !== null && Number.isNaN(distanceM)) {
        issues.push({ line, message: `Distancia no numérica en la línea ${line}.` });
        distanceM = null;
      }
    }

    const rankRaw = cell(row, "rank");
    const rank = rankRaw ? Number(rankRaw) : null;

    const formatRaw = normalizeHeader(cell(row, "format"));
    const format: ResultFormat = (["individual", "doubles", "team", "corporate"] as const).includes(
      formatRaw as ResultFormat,
    )
      ? (formatRaw as ResultFormat)
      : cell(row, "team_name")
        ? "team"
        : "individual";

    drafts.push({
      rank: rank !== null && !Number.isNaN(rank) ? rank : null,
      bib: bib !== null && !Number.isNaN(bib) ? bib : null,
      first_name: firstName,
      last_name: lastName,
      team_name: cell(row, "team_name") || null,
      gender,
      category: cell(row, "category") || null,
      age_group: cell(row, "age_group") || null,
      club: cell(row, "club") || null,
      nationality: cell(row, "nationality") || null,
      format,
      total_seconds: totalSeconds,
      laps,
      distance_m: distanceM,
      status,
      eliminated_lap: cell(row, "eliminated_lap") ? Number(cell(row, "eliminated_lap")) : null,
      notes: cell(row, "notes") || null,
    });
  }

  return { headers, rows: assignRanks(drafts, division), issues, ignored };
}

/**
 * Si el archivo no trae posiciones, se calculan. Cada modalidad ordena distinto
 * y los que no terminaron nunca reciben posición.
 */
export function assignRanks(rows: ResultDraft[], division: string): ResultDraft[] {
  if (rows.some((r) => r.rank !== null)) return rows;

  const { metric, betterIsHigher } = modalityOf(division);
  const value = (r: ResultDraft) =>
    metric === "time" ? r.total_seconds : metric === "laps" ? r.laps : r.distance_m;

  const finished = rows.filter((r) => r.status === "finished" && value(r) !== null);
  const rest = rows.filter((r) => !(r.status === "finished" && value(r) !== null));

  finished.sort((a, b) => {
    const av = value(a) ?? 0;
    const bv = value(b) ?? 0;
    return betterIsHigher ? bv - av : av - bv;
  });

  finished.forEach((r, i) => {
    r.rank = i + 1;
  });
  return [...finished, ...rest];
}

/** Reemplaza los resultados de una división. Devuelve cuántas filas quedaron. */
export async function importResults(
  eventId: string,
  division: string,
  rows: ResultDraft[],
): Promise<number> {
  const supabase = await requireClient();
  const { data, error } = await supabase.rpc("replace_results", {
    p_event_id: eventId,
    p_division: division,
    p_rows: rows,
  });
  if (error) throw translateDbError(error);
  return Number(data ?? 0);
}

export async function deleteResults(eventId: string, division: string): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase
    .from("results")
    .delete()
    .eq("event_id", eventId)
    .eq("division", division);
  if (error) throw translateDbError(error);
}

// ── Temporada (acumulado) ───────────────────────────────────────────────────
//
// El ranking por evento responde "quién ganó en Puebla". El acumulado responde
// "quién va mejor en la temporada", que es lo que sostiene el pase de temporada
// y el pasaporte 5 Circuitos. La suma se hace en la base (RPC `season_standings`,
// migración 0014) porque cruza las cinco paradas: traer todas las filas al
// navegador para sumarlas serían decenas de miles de registros.

/** Cuántas de las cinco paradas cuentan. Espejo del default `p_best_of` de la RPC. */
export const SEASON_BEST_OF = 4;

/** Bono por tomar la salida en las cinco paradas. Espejo de la constante en 0014. */
export const SEASON_PASSPORT_BONUS = 25;

/**
 * Puntos de una parada. Espejo exacto de `public.season_points()` en la
 * migración 0014: la base es la que manda, esta copia solo existe para explicar
 * el sistema en la UI sin una consulta extra. Si cambia una, cambia la otra.
 *
 * Ganar son 100 puntos y cada lugar vale uno menos, con piso de 5 para que la
 * parada más concurrida no valga menos que una chica. El DNF vale 1: tomar la
 * salida es parte del pasaporte, pero no puede empatar a quien sí terminó.
 */
export function seasonPoints(rank: number | null, status: ResultStatus): number {
  if (status === "finished") return rank === null ? 5 : Math.max(101 - rank, 5);
  return status === "dnf" ? 1 : 0;
}

/**
 * A qué temporada pertenece una fecha. Espejo de `public.season_of()`: el
 * calendario cruza el año (sep 2027 → feb 2028), así que agrupar por año natural
 * partiría la temporada en dos. Corte en julio.
 */
export function seasonOf(dateIso: string): string {
  const [yearRaw, monthRaw] = dateIso.split("-");
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return "";
  return month >= 7 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

export interface SeasonStanding {
  personKey: string;
  name: string;
  club: string | null;
  gender: "F" | "M" | "X" | null;
  category: string | null;
  season: string;
  /** Paradas en las que participó, corridas o no terminadas. */
  eventsRun: number;
  /** De esas, cuántas entraron al conteo de las mejores N. */
  countedEvents: number;
  basePoints: number;
  bonus: number;
  totalPoints: number;
  bestRank: number | null;
  podiums: number;
  eventIds: string[];
}

interface SeasonStandingRow {
  person_key: string;
  name: string | null;
  club: string | null;
  gender: "F" | "M" | "X" | null;
  category: string | null;
  season: string | null;
  events_run: number | null;
  counted_events: number | null;
  base_points: number | null;
  bonus: number | null;
  total_points: number | null;
  best_rank: number | null;
  podiums: number | null;
  event_ids: string[] | null;
}

/**
 * Acumulado de temporada, ya ordenado por la base. Nunca lanza: igual que
 * `getResultEvents()`, un acumulado vacío es el estado normal antes de que se
 * corra la primera parada, no un error que deba tumbar la página.
 */
export async function getSeasonStandings(
  opts: { season?: string; division?: string; gender?: string; bestOf?: number } = {},
): Promise<SeasonStanding[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("season_standings", {
    p_season: opts.season ?? null,
    p_division: opts.division ?? null,
    p_gender: opts.gender ?? null,
    p_best_of: opts.bestOf ?? SEASON_BEST_OF,
  });

  if (error || !data) {
    console.warn("[results] no se pudo leer el acumulado de temporada", error);
    return [];
  }

  return (data as SeasonStandingRow[]).map((r) => ({
    personKey: r.person_key,
    name: r.name ?? "—",
    club: r.club,
    gender: r.gender,
    category: r.category,
    season: r.season ?? "",
    eventsRun: Number(r.events_run ?? 0),
    countedEvents: Number(r.counted_events ?? 0),
    basePoints: Number(r.base_points ?? 0),
    bonus: Number(r.bonus ?? 0),
    totalPoints: Number(r.total_points ?? 0),
    bestRank: r.best_rank,
    podiums: Number(r.podiums ?? 0),
    eventIds: r.event_ids ?? [],
  }));
}

export interface SeasonGroup {
  season: string;
  eventIds: string[];
  divisions: string[];
}

/**
 * Qué temporadas hay, deducidas del catálogo que la página de ranking ya cargó.
 * Evita una consulta más solo para poblar el selector. De la más reciente a la
 * más vieja, porque es la que la gente busca.
 */
export function seasonsFromCatalog(catalog: ResultEvent[]): SeasonGroup[] {
  const bySeason = new Map<string, SeasonGroup>();

  for (const event of catalog) {
    const season = seasonOf(event.date);
    if (!season) continue;
    const group = bySeason.get(season) ?? { season, eventIds: [], divisions: [] };
    group.eventIds.push(event.eventId);
    for (const d of event.divisions) {
      if (!group.divisions.includes(d.division)) group.divisions.push(d.division);
    }
    bySeason.set(season, group);
  }

  return [...bySeason.values()].sort((a, b) => b.season.localeCompare(a.season));
}

/** Plantilla de ejemplo para que el admin sepa qué columnas se esperan. */
export function csvTemplate(division: string): string {
  const metric = modalityOf(division).metric;
  const marca = metric === "time" ? "tiempo" : metric === "laps" ? "vueltas" : "distancia_km";
  const ejemplo = metric === "time" ? "48:12" : metric === "laps" ? "14" : "32.5";

  return [
    `pos,dorsal,nombre,apellido,genero,categoria,club,${marca},estado`,
    `1,101,Ana,Torres,F,Femenil 25-29,Club Puebla,${ejemplo},finished`,
    `2,102,Luis,Hernández,M,Varonil 30-34,,${ejemplo},finished`,
    `,103,Sofía,Ramos,F,Femenil 30-34,,,dnf`,
  ].join("\n");
}
