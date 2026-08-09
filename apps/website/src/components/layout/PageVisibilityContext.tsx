import { createContext, useContext } from "react";

/**
 * Mapa `pageId → visible` disponible para todo el árbol.
 *
 * Va por contexto y no por props porque quien necesita el dato son enlaces sueltos
 * repartidos por veinte componentes, y encadenarlo a mano habría convertido cada
 * sección en un pasamanos.
 *
 * El valor por defecto es un mapa vacío, que `isPageVisible` interpreta como "todo
 * visible": si algo falla al leer la base, el sitio se muestra completo en vez de
 * esconder sus propios enlaces.
 */
const PageVisibilityContext = createContext<Record<string, boolean>>({});

export const PageVisibilityProvider = PageVisibilityContext.Provider;

export function usePageVisibility(): Record<string, boolean> {
  return useContext(PageVisibilityContext);
}
