import { describe, expect, it } from "vitest";
import { isPageVisible } from "./site-pages";

/**
 * El caso del mapa vacío es el más importante de los tres: `{}` es exactamente lo
 * que devuelve getPageVisibility() cuando la consulta falla o no hay base
 * configurada. Si isPageVisible respondiera false ahí, un error de red pasajero
 * dejaría el sitio entero en 404.
 */
describe("isPageVisible", () => {
  it("oculta una página marcada como no visible", () => {
    expect(isPageVisible({ campeonatos: false }, "campeonatos")).toBe(false);
  });

  it("muestra una página marcada como visible", () => {
    expect(isPageVisible({ campeonatos: true }, "campeonatos")).toBe(true);
  });

  it("falla abierto: sin datos, todo se muestra", () => {
    expect(isPageVisible({}, "campeonatos")).toBe(true);
    expect(isPageVisible({ eventos: false }, "pagina-nueva-sin-fila")).toBe(true);
  });
});
