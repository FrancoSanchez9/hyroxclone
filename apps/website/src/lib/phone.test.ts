import { describe, expect, it } from "vitest";
import { E164_MX, formatMx, isValidMx, maskPhone, toE164Mx } from "./phone";

const CANONICAL = "+525512345678";

describe("toE164Mx", () => {
  it("acepta los 10 dígitos nacionales tal cual", () => {
    expect(toE164Mx("5512345678")).toBe(CANONICAL);
  });

  it("tolera espacios, guiones, paréntesis y puntos", () => {
    expect(toE164Mx("55 1234 5678")).toBe(CANONICAL);
    expect(toE164Mx("55-1234-5678")).toBe(CANONICAL);
    expect(toE164Mx("(55) 1234 5678")).toBe(CANONICAL);
    expect(toE164Mx("55.1234.5678")).toBe(CANONICAL);
    expect(toE164Mx("  5512345678  ")).toBe(CANONICAL);
  });

  it("quita el 1 extra que arrastra WhatsApp", () => {
    expect(toE164Mx("+52 1 55 1234 5678")).toBe(CANONICAL);
    expect(toE164Mx("5215512345678")).toBe(CANONICAL);
    expect(toE164Mx("15512345678")).toBe(CANONICAL);
  });

  it("quita la lada de país con y sin +", () => {
    expect(toE164Mx("+525512345678")).toBe(CANONICAL);
    expect(toE164Mx("525512345678")).toBe(CANONICAL);
    expect(toE164Mx("+52 55 1234 5678")).toBe(CANONICAL);
  });

  it("quita los prefijos nacionales viejos 01, 044 y 045", () => {
    expect(toE164Mx("01 55 1234 5678")).toBe(CANONICAL);
    expect(toE164Mx("044 55 1234 5678")).toBe(CANONICAL);
    expect(toE164Mx("045 55 1234 5678")).toBe(CANONICAL);
  });

  it("quita el prefijo internacional marcado como 00", () => {
    expect(toE164Mx("0052 55 1234 5678")).toBe(CANONICAL);
    expect(toE164Mx("00 521 55 1234 5678")).toBe(CANONICAL);
  });

  it("colapsa todas las variantes al MISMO string, que es el punto de la función", () => {
    const variantes = [
      "5512345678",
      "55 1234 5678",
      "+525512345678",
      "+5215512345678",
      "044 55 1234 5678",
      "0052 55 1234 5678",
    ];
    expect(new Set(variantes.map(toE164Mx)).size).toBe(1);
  });

  it("rechaza entradas vacías o nulas", () => {
    expect(toE164Mx("")).toBeNull();
    expect(toE164Mx("   ")).toBeNull();
    expect(toE164Mx(null)).toBeNull();
    expect(toE164Mx(undefined)).toBeNull();
  });

  it("rechaza longitudes que no llegan o se pasan", () => {
    expect(toE164Mx("551234567")).toBeNull();
    expect(toE164Mx("55123456789")).toBeNull();
    expect(toE164Mx("5512345678901234")).toBeNull();
  });

  it("rechaza basura sin dígitos", () => {
    expect(toE164Mx("no tengo teléfono")).toBeNull();
    expect(toE164Mx("+++")).toBeNull();
    expect(toE164Mx("()-. ")).toBeNull();
  });

  it("rechaza nacionales que empiezan en 0 o 1, que no son ladas válidas", () => {
    expect(toE164Mx("0512345678")).toBeNull();
    expect(toE164Mx("1112345678")).toBeNull();
  });

  it("rechaza otros países en vez de reinterpretarlos como mexicanos", () => {
    expect(toE164Mx("+1 555 123 4567")).toBeNull();
    expect(toE164Mx("+34 612 345 678")).toBeNull();
    expect(toE164Mx("+57 300 123 4567")).toBeNull();
  });

  it("todo resultado no nulo cumple el check de la base", () => {
    for (const entrada of ["8112345678", "3312345678", "+52 999 123 4567", "2211234567"]) {
      const out = toE164Mx(entrada);
      expect(out).not.toBeNull();
      expect(E164_MX.test(out as string)).toBe(true);
    }
  });

  it("es idempotente: normalizar dos veces no cambia el resultado", () => {
    expect(toE164Mx(toE164Mx("044 55 1234 5678"))).toBe(CANONICAL);
  });
});

describe("isValidMx", () => {
  it("refleja a toE164Mx", () => {
    expect(isValidMx("55 1234 5678")).toBe(true);
    expect(isValidMx("123")).toBe(false);
    expect(isValidMx(undefined)).toBe(false);
  });
});

describe("maskPhone", () => {
  it("deja ver solo los últimos cuatro dígitos", () => {
    expect(maskPhone(CANONICAL)).toBe("+52 ••• ••• 5678");
  });

  it("devuelve cadena vacía cuando no hay nada que enmascarar", () => {
    expect(maskPhone(null)).toBe("");
    expect(maskPhone("")).toBe("");
    expect(maskPhone("+52 1")).toBe("");
  });
});

describe("formatMx", () => {
  it("agrupa el número para leerlo en voz alta", () => {
    expect(formatMx(CANONICAL)).toBe("+52 55 1234 5678");
  });

  it("devuelve la entrada intacta si no es canónica", () => {
    expect(formatMx("5512345678")).toBe("5512345678");
    expect(formatMx(null)).toBe("");
  });
});
