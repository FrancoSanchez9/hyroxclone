import { describe, expect, it } from "vitest";
import { applyBlankPages, isPageVisible } from "./site-pages";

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

/**
 * La exención de la portada es la prueba que no se puede perder: si un día alguien
 * apaga los seis bloques del home, el sitio entero NO puede irse a 404.
 */
describe("applyBlankPages", () => {
  const pages = {
    home: { visible: true, canHide: false },
    eventos: { visible: true, canHide: true },
    faq: { visible: true, canHide: true },
    contacto: { visible: false, canHide: true },
  };

  it("apaga la página que se quedó sin bloques visibles", () => {
    expect(applyBlankPages(pages, ["eventos"])).toMatchObject({ eventos: false, faq: true });
  });

  it("nunca apaga una página que no se puede ocultar, aunque quede en blanco", () => {
    expect(applyBlankPages(pages, ["home"]).home).toBe(true);
  });

  it("respeta el interruptor manual y no lo reenciende", () => {
    expect(applyBlankPages(pages, []).contacto).toBe(false);
  });

  it("falla abierto: sin filas de página, no inventa visibilidad", () => {
    expect(applyBlankPages({}, ["eventos"])).toEqual({ eventos: false });
  });
});
