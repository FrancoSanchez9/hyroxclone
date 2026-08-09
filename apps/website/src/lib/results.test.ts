import { describe, expect, it } from "vitest";
import {
  assignRanks,
  formatDistance,
  formatTime,
  modalityOf,
  parseResultsCsv,
  parseTimeToSeconds,
  seasonOf,
  seasonPoints,
  seasonsFromCatalog,
} from "./results";

describe("parseTimeToSeconds", () => {
  it("lee mm:ss y h:mm:ss", () => {
    expect(parseTimeToSeconds("55:39")).toBe(55 * 60 + 39);
    expect(parseTimeToSeconds("1:02:33")).toBe(3600 + 2 * 60 + 33);
  });
  it("devuelve null con basura", () => {
    expect(parseTimeToSeconds("abc")).toBeNull();
    expect(parseTimeToSeconds("")).toBeNull();
  });
});

describe("formato", () => {
  it("omite la hora cuando no aplica", () => {
    expect(formatTime(3339)).toBe("55:39");
    expect(formatTime(3753)).toBe("1:02:33");
    expect(formatTime(null)).toBe("—");
  });
  it("muestra distancia en km", () => {
    expect(formatDistance(32500)).toBe("32.5 km");
  });
});

describe("modalidades", () => {
  it("mapea cada división a su métrica", () => {
    expect(modalityOf("La Última Vuelta").metric).toBe("laps");
    expect(modalityOf("Cada Paso Cuenta").metric).toBe("distance");
    expect(modalityOf("5K").metric).toBe("time");
    expect(modalityOf("Una división nueva").metric).toBe("time");
  });
});

describe("parseResultsCsv — CSV real", () => {
  it("respeta comas dentro de comillas", () => {
    const csv = [
      "pos,dorsal,nombre,apellido,club,tiempo",
      '1,101,Ana,Torres,"Club Puebla, A.C.",48:12',
    ].join("\n");
    const { rows, issues } = parseResultsCsv(csv, "5K");
    expect(rows).toHaveLength(1);
    expect(rows[0].club).toBe("Club Puebla, A.C.");
    expect(rows[0].total_seconds).toBe(48 * 60 + 12);
    expect(issues).toHaveLength(0);
  });

  it("acepta comillas escapadas y CRLF de Excel", () => {
    const csv = 'dorsal,nombre,tiempo\r\n101,"Ana ""La Fiera""",48:12\r\n';
    const { rows } = parseResultsCsv(csv, "5K");
    // La columna es `nombre`, no `nombre completo`: el valor no se parte.
    expect(rows[0].first_name).toBe('Ana "La Fiera"');
    expect(rows[0].total_seconds).toBe(48 * 60 + 12);
  });

  it("separa nombre y apellidos solo con la columna de nombre completo", () => {
    const csv = "dorsal,nombre completo,tiempo\n101,Ana Mar\u00eda Torres Ruiz,48:12";
    const { rows } = parseResultsCsv(csv, "5K");
    expect(rows[0].first_name).toBe("Ana");
    expect(rows[0].last_name).toBe("Mar\u00eda Torres Ruiz");
  });

  it("reconoce encabezados con acentos y mayúsculas", () => {
    const csv = "POSICIÓN,Dorsal,Nombre Completo,Género,Tiempo\n1,7,Ana Torres,Femenil,48:12";
    const { rows, issues } = parseResultsCsv(csv, "10K");
    expect(rows[0].bib).toBe(7);
    expect(rows[0].first_name).toBe("Ana");
    expect(rows[0].last_name).toBe("Torres");
    expect(rows[0].gender).toBe("F");
    expect(issues).toHaveLength(0);
  });

  it("avisa de dorsales repetidos", () => {
    const csv = "dorsal,nombre,tiempo\n101,Ana,48:12\n101,Luis,49:00";
    const { issues } = parseResultsCsv(csv, "5K");
    expect(issues.some((i) => i.message.includes("repetido"))).toBe(true);
  });

  it("marca tiempos ilegibles sin tirar el resto", () => {
    const csv = "dorsal,nombre,tiempo\n101,Ana,48:12\n102,Luis,cuarenta y nueve";
    const { rows, issues } = parseResultsCsv(csv, "5K");
    expect(rows).toHaveLength(2);
    expect(issues.some((i) => i.line === 3)).toBe(true);
  });

  it("interpreta DNF y no le asigna posición", () => {
    const csv = "dorsal,nombre,tiempo,estado\n101,Ana,48:12,finished\n102,Luis,,DNF";
    const { rows } = parseResultsCsv(csv, "5K");
    expect(rows.find((r) => r.bib === 101)?.rank).toBe(1);
    expect(rows.find((r) => r.bib === 102)?.status).toBe("dnf");
    expect(rows.find((r) => r.bib === 102)?.rank).toBeNull();
  });
});

describe("assignRanks — cada modalidad ordena distinto", () => {
  const base = {
    bib: null,
    first_name: null,
    last_name: null,
    team_name: null,
    gender: null,
    category: null,
    age_group: null,
    club: null,
    nationality: null,
    format: "individual" as const,
    status: "finished" as const,
    eliminated_lap: null,
    notes: null,
    total_seconds: null,
    laps: null,
    distance_m: null,
  };

  it("por tiempo gana el menor", () => {
    const rows = assignRanks(
      [
        { ...base, rank: null, total_seconds: 3000 },
        { ...base, rank: null, total_seconds: 2800 },
      ],
      "5K",
    );
    expect(rows[0].total_seconds).toBe(2800);
    expect(rows[0].rank).toBe(1);
  });

  it("por vueltas gana el mayor", () => {
    const rows = assignRanks(
      [
        { ...base, rank: null, laps: 12 },
        { ...base, rank: null, laps: 15 },
      ],
      "La Última Vuelta",
    );
    expect(rows[0].laps).toBe(15);
    expect(rows[0].rank).toBe(1);
  });

  it("por distancia gana el mayor", () => {
    const rows = assignRanks(
      [
        { ...base, rank: null, distance_m: 30000 },
        { ...base, rank: null, distance_m: 42000 },
      ],
      "Cada Paso Cuenta",
    );
    expect(rows[0].distance_m).toBe(42000);
  });

  it("respeta las posiciones del archivo si vienen", () => {
    const rows = assignRanks(
      [
        { ...base, rank: 2, total_seconds: 2800 },
        { ...base, rank: 1, total_seconds: 3000 },
      ],
      "5K",
    );
    expect(rows[0].rank).toBe(2);
  });
});

describe("distancia sin unidad", () => {
  it("trata decimales como kilómetros", () => {
    const csv = "dorsal,nombre,distancia\n101,Ana,32.5";
    const { rows } = parseResultsCsv(csv, "Cada Paso Cuenta");
    expect(rows[0].distance_m).toBe(32500);
  });
  it("trata enteros grandes como metros", () => {
    const csv = "dorsal,nombre,distancia\n101,Ana,32500";
    const { rows } = parseResultsCsv(csv, "Cada Paso Cuenta");
    expect(rows[0].distance_m).toBe(32500);
  });
});

// Estos casos son los mismos que verifica public.season_points() en la migración
// 0014: si la curva cambia en la base y no aquí, este bloque lo delata.
describe("seasonPoints", () => {
  it("da 100 al ganador y uno menos por lugar", () => {
    expect(seasonPoints(1, "finished")).toBe(100);
    expect(seasonPoints(2, "finished")).toBe(99);
  });
  it("nunca baja de 5 en la cola del pelotón", () => {
    expect(seasonPoints(96, "finished")).toBe(5);
    expect(seasonPoints(500, "finished")).toBe(5);
  });
  it("trata al finisher sin posición como el último puntuable", () => {
    expect(seasonPoints(null, "finished")).toBe(5);
  });
  it("premia el DNF sin empatarlo con quien terminó", () => {
    expect(seasonPoints(3, "dnf")).toBe(1);
  });
  it("no da puntos a quien no arrancó ni al descalificado", () => {
    expect(seasonPoints(null, "dns")).toBe(0);
    expect(seasonPoints(1, "dq")).toBe(0);
  });
});

describe("seasonOf", () => {
  it("mantiene junta la temporada que cruza el año", () => {
    expect(seasonOf("2027-09-12")).toBe("2027-2028");
    expect(seasonOf("2028-02-13")).toBe("2027-2028");
  });
  it("corta en julio", () => {
    expect(seasonOf("2027-07-01")).toBe("2027-2028");
    expect(seasonOf("2027-06-30")).toBe("2026-2027");
  });
});

describe("seasonsFromCatalog", () => {
  const catalog = [
    {
      eventId: "cdmx-2027",
      eventName: "CDMX",
      city: "CDMX",
      date: "2028-02-13",
      divisions: [{ division: "5K", entries: 10 }],
    },
    {
      eventId: "puebla-2026",
      eventName: "Puebla",
      city: "Puebla",
      date: "2027-09-12",
      divisions: [
        { division: "5K", entries: 20 },
        { division: "La Última Vuelta", entries: 5 },
      ],
    },
    {
      eventId: "vieja",
      eventName: "Vieja",
      city: "León",
      date: "2026-10-01",
      divisions: [{ division: "10K", entries: 3 }],
    },
  ];

  it("agrupa las paradas que cruzan el año en una sola temporada", () => {
    const groups = seasonsFromCatalog(catalog);
    expect(groups[0].season).toBe("2027-2028");
    expect(groups[0].eventIds).toEqual(["cdmx-2027", "puebla-2026"]);
    expect(groups[0].divisions).toEqual(["5K", "La Última Vuelta"]);
  });
  it("ordena de la temporada más reciente a la más vieja", () => {
    expect(seasonsFromCatalog(catalog).map((g) => g.season)).toEqual(["2027-2028", "2026-2027"]);
  });
});
