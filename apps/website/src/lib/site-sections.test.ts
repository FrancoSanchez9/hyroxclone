import { describe, expect, it } from "vitest";
import { computeBlankPages, isVisible } from "./site-sections";

describe("isVisible", () => {
  it("falla abierto: un bloque sin fila se pinta", () => {
    expect(isVisible({}, "hero")).toBe(true);
    expect(isVisible({ hero: false }, "hero")).toBe(false);
  });
});

/**
 * Esta función decide si una página desaparece del sitio, así que el caso que
 * importa es el negativo: basta UN bloque encendido para que la página siga viva.
 */
describe("computeBlankPages", () => {
  it("marca la página cuyos bloques están todos apagados", () => {
    expect(
      computeBlankPages([
        { visible: false, page_id: "eventos" },
        { visible: false, page_id: "eventos" },
        { visible: true, page_id: "faq" },
      ]),
    ).toEqual(["eventos"]);
  });

  it("no marca la página con al menos un bloque encendido", () => {
    expect(
      computeBlankPages([
        { visible: false, page_id: "eventos" },
        { visible: true, page_id: "eventos" },
      ]),
    ).toEqual([]);
  });

  it("no marca páginas sin bloques registrados", () => {
    expect(computeBlankPages([])).toEqual([]);
  });
});
