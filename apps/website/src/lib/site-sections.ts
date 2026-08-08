/**
 * Qué bloques de cada página se publican, según la tabla `site_sections`.
 *
 * Los ids llevan prefijo de ruta ('la-carrera.formato') salvo los seis del home,
 * que son previos a esa convención y viven con page_id='home'.
 *
 * Regla de diseño: **falla abierto**. Si la consulta se cae, la página se pinta
 * completa. Lo contrario — apagar bloques porque la base no respondió —
 * convertiría un problema de red en una página en blanco, que es mucho peor que
 * mostrar de más durante un minuto.
 */
import { requireClient, translateDbError } from "./db";
import { getSupabase } from "./supabase";
import { cachedRead, invalidateCache, VISIBILITY_TTL_MS } from "./ttl-cache";

export interface SiteSection {
  id: string;
  label: string;
  visible: boolean;
  sortOrder: number;
  /** A qué página pertenece el bloque; el panel agrupa por esto. */
  pageId: string;
}

interface SiteSectionRow {
  id: string;
  label: string;
  visible: boolean;
  sort_order: number;
  page_id: string;
}

const CACHE_KEY = "site-sections:visibility";

/** Lo mínimo que hace falta para el render público de bloques y páginas. */
interface SectionState {
  /** Mapa `id → visible`. */
  visibility: Record<string, boolean>;
  /** Páginas cuyos bloques están TODOS apagados: quedarían en blanco. */
  blankPages: string[];
}

const EMPTY_STATE: SectionState = { visibility: {}, blankPages: [] };

/**
 * Una página está "en blanco" cuando tiene bloques registrados y ninguno visible.
 *
 * Una página sin ninguna fila en `site_sections` NO cuenta: sus rutas legales o de
 * formulario pintan contenido fijo que el panel nunca apagó, y marcarlas en blanco
 * las tumbaría a todas de golpe.
 */
export function computeBlankPages(rows: { visible: boolean; page_id: string }[]): string[] {
  const anyVisible = new Map<string, boolean>();
  for (const row of rows) {
    anyVisible.set(row.page_id, (anyVisible.get(row.page_id) ?? false) || row.visible);
  }
  return [...anyVisible].filter(([, visible]) => !visible).map(([pageId]) => pageId);
}

/**
 * Una sola lectura cacheada para las dos preguntas: qué bloque se pinta y qué
 * página se quedó sin ninguno. Separarlas serían dos viajes a Supabase por render
 * sobre exactamente las mismas filas.
 */
function getSectionState(): Promise<SectionState> {
  return cachedRead(CACHE_KEY, VISIBILITY_TTL_MS, async () => {
    const supabase = await getSupabase();
    if (!supabase) return EMPTY_STATE;

    const { data, error } = await supabase.from("site_sections").select("id, visible, page_id");
    if (error || !data) {
      console.warn("[site-sections] no se pudo leer la visibilidad; se muestra todo.", error);
      return EMPTY_STATE;
    }

    const rows = data as { id: string; visible: boolean; page_id: string }[];
    return {
      visibility: Object.fromEntries(rows.map((r) => [r.id, r.visible])),
      blankPages: computeBlankPages(rows),
    };
  });
}

/**
 * Mapa `id → visible` para el render público. Una sección ausente del mapa se
 * considera visible, así que agregar un bloque nuevo no exige tocar la base antes
 * de que aparezca.
 *
 * Va cacheado porque ahora la piden el loader del root y el de la página en el
 * mismo render, y sin caché serían dos viajes por navegación.
 */
export async function getSectionVisibility(): Promise<Record<string, boolean>> {
  return (await getSectionState()).visibility;
}

/** Para `site-pages`: qué páginas se quedaron sin un solo bloque encendido. */
export async function getBlankPageIds(): Promise<string[]> {
  return (await getSectionState()).blankPages;
}

/** Helper para los componentes: sin dato, se muestra. */
export function isVisible(visibility: Record<string, boolean>, id: string): boolean {
  return visibility[id] !== false;
}

// ── Panel de admin ──────────────────────────────────────────────────────────

export async function listSections(): Promise<SiteSection[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("site_sections")
    .select("id, label, visible, sort_order, page_id")
    .order("page_id", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) throw translateDbError(error);
  return (data as SiteSectionRow[]).map((r) => ({
    id: r.id,
    label: r.label,
    visible: r.visible,
    sortOrder: r.sort_order,
    pageId: r.page_id,
  }));
}

export async function setSectionVisible(id: string, visible: boolean): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("site_sections").update({ visible }).eq("id", id);
  if (error) throw translateDbError(error);
  // El admin acaba de cambiar esto; que lo vea sin esperar al TTL.
  invalidateCache(CACHE_KEY);
}
