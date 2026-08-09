/**
 * Qué páginas completas están publicadas, según la tabla `site_pages`.
 *
 * Apagar una página tiene que hacer tres cosas o no sirve de nada: devolver 404 de
 * verdad (una URL viva sigue en Google), desaparecer del menú y del footer, y ser
 * controlable desde el panel. Este módulo resuelve las dos primeras.
 *
 * Una página cuenta como apagada por dos caminos: porque el admin apagó su
 * interruptor, o porque apagó todos sus bloques y no queda nada que pintar. Ver
 * `applyBlankPages()` para el porqué del segundo.
 *
 * Regla de diseño: **falla abierto**. Si la consulta se cae, `getPageVisibility()`
 * devuelve `{}` y `isPageVisible()` responde `true` para todo. Apagar el sitio
 * entero porque la base no respondió convertiría un problema de red pasajero en un
 * sitio roto, que es mucho peor que mostrar de más durante un minuto.
 */
import { notFound } from "@tanstack/react-router";
import { requireClient, translateDbError } from "./db";
import { getSupabase } from "./supabase";
import { cachedRead, invalidateCache, VISIBILITY_TTL_MS } from "./ttl-cache";
import { getBlankPageIds } from "./site-sections";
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

const CACHE_KEY = "site-pages:visibility";

interface PageFlags {
  visible: boolean;
  canHide: boolean;
}

/**
 * Una página con TODOS sus bloques apagados se trata como apagada.
 *
 * Por qué apagarla y no dejarla responder: antes contestaba 200 con el cuerpo
 * vacío, seguía en el menú y seguía siendo indexable. Eso es peor que un 404 en
 * las tres dimensiones que importan — el visitante que la abre no entiende si el
 * sitio se rompió, Google indexa una URL sin contenido, y el admin ve el enlace en
 * el menú y cree que el panel no guardó. Un 404 es una respuesta honesta: ahora
 * mismo ahí no hay nada que ver. La alternativa que se descartó (sólo avisar en el
 * panel al apagar el último bloque) deja el agujero abierto para todo lo que no
 * pase por ese aviso: un cambio hecho en SQL, un bloque nuevo que nace apagado, o
 * el admin que confirma el aviso sin leerlo. El aviso también se implementa, pero
 * como cortesía en el panel, no como la defensa.
 *
 * Alcance: esto apaga la página tal como la apagaría el interruptor, así que
 * arrastra a las rutas que comparten su id — dejar los bloques de 'eventos' todos
 * apagados también tumba /eventos/:id. Es intencional y es la misma regla que ya
 * regía el interruptor manual; si algún día el detalle debe sobrevivir al listado,
 * lo que hace falta es un id de página propio, no una excepción aquí.
 *
 * `canHide === false` ('home') queda exento: la portada en 404 es el sitio entero
 * caído, y esa protección ya vive en la base justamente para no depender de que
 * ningún código la respete.
 */
export function applyBlankPages(
  pages: Record<string, PageFlags>,
  blankPageIds: string[],
): Record<string, boolean> {
  const visibility: Record<string, boolean> = {};
  for (const [id, flags] of Object.entries(pages)) visibility[id] = flags.visible;

  for (const id of blankPageIds) {
    const flags = pages[id];
    if (flags && !flags.canHide) continue;
    visibility[id] = false;
  }
  return visibility;
}

/** Lectura cruda de la tabla, cacheada. La regla de "en blanco" se aplica fuera. */
function getPageFlags(): Promise<Record<string, PageFlags>> {
  return cachedRead(CACHE_KEY, VISIBILITY_TTL_MS, async () => {
    const supabase = await getSupabase();
    if (!supabase) return {};

    const { data, error } = await supabase.from("site_pages").select("id, visible, can_hide");
    if (error || !data) {
      console.warn("[site-pages] no se pudo leer la visibilidad; se muestra todo.", error);
      return {};
    }

    return Object.fromEntries(
      (data as { id: string; visible: boolean; can_hide: boolean }[]).map((r) => [
        r.id,
        { visible: r.visible, canHide: r.can_hide },
      ]),
    );
  });
}

/**
 * Mapa `id → visible`. Una página ausente del mapa se considera visible, así que
 * agregar una ruta nueva no exige tocar la base antes de que responda.
 *
 * Las dos lecturas van en paralelo y las dos están cacheadas, así que combinarlas
 * no agrega latencia al render.
 */
export async function getPageVisibility(): Promise<Record<string, boolean>> {
  const [pages, blankPageIds] = await Promise.all([getPageFlags(), getBlankPageIds()]);
  return applyBlankPages(pages, blankPageIds);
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

/**
 * El id de página al que apunta una ruta interna. Los ids coinciden con el primer
 * segmento del path ("/eventos/puebla-2026" → "eventos"), así que el detalle de un
 * evento hereda la visibilidad de su listado — que es la misma regla que ya aplica
 * el guard de esas rutas.
 *
 * Devuelve null para "/" y para lo que no sea una ruta interna: la portada no se
 * puede apagar y un enlace externo no tiene página que consultar.
 */
export function pageIdFromPath(to: string): string | null {
  if (!to.startsWith("/") || to === "/") return null;
  const segment = to.slice(1).split(/[/?#]/)[0];
  return segment || null;
}
