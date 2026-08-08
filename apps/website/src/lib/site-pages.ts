/**
 * Qué páginas completas están publicadas, según la tabla `site_pages`.
 *
 * Apagar una página tiene que hacer tres cosas o no sirve de nada: devolver 404 de
 * verdad (una URL viva sigue en Google), desaparecer del menú y del footer, y ser
 * controlable desde el panel. Este módulo resuelve las dos primeras.
 *
 * Regla de diseño: **falla abierto**. Si la consulta se cae, `getPageVisibility()`
 * devuelve `{}` y `isPageVisible()` responde `true` para todo. Apagar el sitio
 * entero porque la base no respondió convertiría un problema de red pasajero en un
 * sitio roto, que es mucho peor que mostrar de más durante un minuto.
 */
import { notFound } from "@tanstack/react-router";
import { requireClient, translateDbError } from "./db";
import { getSupabase } from "./supabase";
import { cachedRead, invalidateCache } from "./ttl-cache";
import { setNotFoundStatus } from "./http-status";

export interface SitePage {
  id: string;
  label: string;
  path: string;
  visible: boolean;
  canHide: boolean;
  sortOrder: number;
}

interface SitePageRow {
  id: string;
  label: string;
  path: string;
  visible: boolean;
  can_hide: boolean;
  sort_order: number;
}

/**
 * TTL corto a propósito: la caché es por proceso, así que este número es cuánto
 * tarda en verse en producción un cambio hecho en el panel. Subirlo ahorraría
 * consultas que ya son baratas a cambio de que el admin crea que el panel no
 * guardó.
 */
export const VISIBILITY_TTL_MS = 30_000;

const CACHE_KEY = "site-pages:visibility";

/**
 * Mapa `id → visible`. Una página ausente del mapa se considera visible, así que
 * agregar una ruta nueva no exige tocar la base antes de que responda.
 */
export function getPageVisibility(): Promise<Record<string, boolean>> {
  return cachedRead(CACHE_KEY, VISIBILITY_TTL_MS, async () => {
    const supabase = await getSupabase();
    if (!supabase) return {};

    const { data, error } = await supabase.from("site_pages").select("id, visible");
    if (error || !data) {
      console.warn("[site-pages] no se pudo leer la visibilidad; se muestra todo.", error);
      return {};
    }

    return Object.fromEntries(
      (data as { id: string; visible: boolean }[]).map((r) => [r.id, r.visible]),
    );
  });
}

/** Helper para los componentes de navegación: sin dato, se muestra. */
export function isPageVisible(visibility: Record<string, boolean>, id: string): boolean {
  return visibility[id] !== false;
}

/**
 * Guard para el `beforeLoad` de cada ruta pública.
 *
 * Va en beforeLoad y no en el loader ni en el componente porque es la única fase
 * que corre antes de cargar datos (una página apagada no dispara sus consultas) y
 * porque llega a tiempo para marcar el status de la respuesta SSR.
 */
export async function guardPage(id: string): Promise<void> {
  const visibility = await getPageVisibility();
  if (isPageVisible(visibility, id)) return;

  await setNotFoundStatus();
  throw notFound();
}

// ── Panel de admin ──────────────────────────────────────────────────────────

export async function listPages(): Promise<SitePage[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("site_pages")
    .select("id, label, path, visible, can_hide, sort_order")
    .order("sort_order", { ascending: true });

  if (error) throw translateDbError(error);
  return (data as SitePageRow[]).map((r) => ({
    id: r.id,
    label: r.label,
    path: r.path,
    visible: r.visible,
    canHide: r.can_hide,
    sortOrder: r.sort_order,
  }));
}

export async function setPageVisible(id: string, visible: boolean): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("site_pages").update({ visible }).eq("id", id);
  if (error) throw translateDbError(error);
  // El admin acaba de cambiar esto; que lo vea sin esperar al TTL.
  invalidateCache(CACHE_KEY);
}
