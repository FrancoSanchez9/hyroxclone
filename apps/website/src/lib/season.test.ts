import { describe, expect, it } from "vitest";
import { SEASON_NAME, SEASON_YEAR_RANGE } from "@/data/season";
import { seasonName, seasonYearRange } from "./season";

describe("seasonYearRange", () => {
  it("toma el mínimo y el máximo de las fechas", () => {
    expect(
      seasonYearRange([{ date: "2027-09-12" }, { date: "2027-11-07" }, { date: "2028-02-13" }]),
    ).toBe("2027–2028");
  });

  it("devuelve un solo año cuando la temporada no cruza el calendario", () => {
    expect(seasonYearRange([{ date: "2027-03-01" }, { date: "2027-11-07" }])).toBe("2027");
  });

  it("amplía el rango con endDate", () => {
    expect(seasonYearRange([{ date: "2028-12-30", endDate: "2029-01-02" }])).toBe("2028–2029");
  });

  it("cae al respaldo con la lista vacía", () => {
    expect(seasonYearRange([])).toBe(SEASON_YEAR_RANGE);
  });

  it("ignora fechas vacías o ilegibles", () => {
    expect(seasonYearRange([{ date: "" }, { date: "sin fecha" }, { date: "2030-05-01" }])).toBe(
      "2030",
    );
    expect(seasonYearRange([{ date: "" }, { date: "0001-01-01" }])).toBe(SEASON_YEAR_RANGE);
  });
});

describe("seasonName", () => {
  it("antepone la palabra Temporada al rango derivado", () => {
    expect(seasonName([{ date: "2027-09-12" }, { date: "2028-02-13" }])).toBe(
      "Temporada 2027–2028",
    );
  });

  it("coincide con la constante de respaldo sin eventos", () => {
    expect(seasonName([])).toBe(SEASON_NAME);
  });
});
