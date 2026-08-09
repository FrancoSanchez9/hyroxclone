import { createFileRoute } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { useEffect, useMemo, useState } from "react";
import { m } from "framer-motion";
import { AnimatedTitle } from "@/components/ui/AnimatedTitle";
import { getEvents } from "@/lib/events";
import { seasonName } from "@/lib/season";
import {
  displayName,
  getResultEvents,
  getResults,
  getSeasonStandings,
  seasonOf,
  seasonsFromCatalog,
  SEASON_BEST_OF,
  SEASON_PASSPORT_BONUS,
  type RaceResult,
  type SeasonStanding,
} from "@/lib/results";
import { RankingPodium } from "@/components/sections/ranking/RankingPodium";
import { ResultsTable } from "@/components/sections/ranking/ResultsTable";
import { SeasonPodium } from "@/components/sections/ranking/SeasonPodium";
import { SeasonTable } from "@/components/sections/ranking/SeasonTable";
import { Select } from "@/components/sections/ranking/Select";
import { TextInput } from "@/components/sections/ranking/TextInput";
import { ACCENT_INK } from "@/lib/theme";

const PAGE_SIZES = [25, 50, 100];
const ALL = "Todas";
/** Teclear en una lista de hasta 100 filas no puede re-renderizar la tabla en cada letra. */
const QUERY_DEBOUNCE_MS = 150;

const MODE_OPTIONS = [
  { value: "event", label: "Por evento" },
  { value: "season", label: "Temporada completa" },
];

/**
 * El evento y la división se leen en el servidor (SSR) porque definen qué
 * resultados existen; los filtros de categoría, género y nombre se aplican en
 * el navegador sobre esa lista, que ya viene completa.
 *
 * El acumulado de temporada es un segundo modo sobre la misma página: comparte
 * filtros, paginación y layout, pero su unidad es un corredor con sus puntos de
 * toda la temporada, no una marca de un evento. Por eso `mode` y no una ruta
 * aparte — quien mira Puebla quiere ver el acumulado sin perder el contexto.
 *
 * Ese cambio de modo tiene su propio control ("Vista"). Antes viajaba escondido
 * como una opción más del selector de Evento, con un prefijo mágico en el value:
 * cambiar de modo no se leía como una decisión, se leía como elegir otro evento.
 */
function RankingPage() {
  const { catalog, initial, events, seasons, seasonInitial } = Route.useLoaderData();

  const [mode, setMode] = useState<"event" | "season">("event");
  const [eventId, setEventId] = useState(initial?.eventId ?? "");
  const [division, setDivision] = useState(initial?.division ?? "");
  const [results, setResults] = useState<RaceResult[]>(initial?.results ?? []);
  const [loading, setLoading] = useState(false);

  const [season, setSeason] = useState(seasonInitial?.season ?? seasons[0]?.season ?? "");
  // La modalidad del acumulado vive aparte de la del evento: al volver a "por
  // evento" la división de la carrera debe seguir donde estaba.
  const [seasonDivision, setSeasonDivision] = useState(ALL);
  const [standings, setStandings] = useState<SeasonStanding[]>(seasonInitial?.standings ?? []);

  const [category, setCategory] = useState(ALL);
  const [gender, setGender] = useState(ALL);
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);

  // Debounce del buscador: el filtrado memoizado sólo se rehace cuando la
  // escritura se detiene, no en cada tecla sobre 100 filas.
  useEffect(() => {
    const id = window.setTimeout(() => {
      setQuery(queryInput);
      setPage(1);
    }, QUERY_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [queryInput]);

  const event = catalog.find((e) => e.eventId === eventId);
  const seasonGroup = seasons.find((s) => s.season === season);

  /** Los filtros de cliente se reinician con cada carga: no aplican al conjunto nuevo. */
  const resetFilters = () => {
    setPage(1);
    setCategory(ALL);
    setGender(ALL);
  };

  /** Deja la lista completa a la vista desde el estado vacío, sin ir a buscar seis controles. */
  const clearFilters = () => {
    setCategory(ALL);
    setGender(ALL);
    setQueryInput("");
    setQuery("");
    setPage(1);
  };

  const load = async (nextEvent: string, nextDivision: string) => {
    setLoading(true);
    resetFilters();
    try {
      setResults(await getResults(nextEvent, nextDivision));
    } finally {
      setLoading(false);
    }
  };

  const loadSeason = async (nextSeason: string, nextDivision: string) => {
    setLoading(true);
    resetFilters();
    try {
      // La división se filtra en la base, no en cliente: los puntos de las
      // mejores 4 paradas cambian si se restringe la modalidad, así que recortar
      // la lista ya agregada daría totales que no corresponden.
      setStandings(
        await getSeasonStandings({
          season: nextSeason,
          division: nextDivision === ALL ? undefined : nextDivision,
        }),
      );
    } finally {
      setLoading(false);
    }
  };

  const changeMode = (next: string) => {
    if (next === "season") {
      setMode("season");
      resetFilters();
      void loadSeason(season, seasonDivision);
      return;
    }
    setMode("event");
    resetFilters();
    if (eventId && division) void load(eventId, division);
  };

  const changeEvent = (id: string) => {
    const next = catalog.find((e) => e.eventId === id);
    const nextDivision = next?.divisions[0]?.division ?? "";
    setEventId(id);
    setDivision(nextDivision);
    if (nextDivision) void load(id, nextDivision);
  };

  const changeSeason = (next: string) => {
    setSeason(next);
    void loadSeason(next, seasonDivision);
  };

  const changeDivision = (d: string) => {
    if (mode === "season") {
      setSeasonDivision(d);
      void loadSeason(season, d);
    } else {
      setDivision(d);
      void load(eventId, d);
    }
  };

  const categories = useMemo(() => {
    const source =
      mode === "season" ? standings.map((s) => s.category) : results.map((r) => r.category);
    return [ALL, ...new Set(source.filter((c): c is string => Boolean(c)))];
  }, [mode, results, standings]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return results.filter((r) => {
      if (category !== ALL && r.category !== category) return false;
      if (gender !== ALL && r.gender !== gender) return false;
      if (needle) {
        const haystack = `${displayName(r)} ${r.club ?? ""} ${r.bib ?? ""}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [results, category, gender, query]);

  const filteredSeason = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return standings.filter((s) => {
      if (category !== ALL && s.category !== category) return false;
      if (gender !== ALL && s.gender !== gender) return false;
      if (needle) {
        const haystack = `${s.name} ${s.club ?? ""}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [standings, category, gender, query]);

  const isSeason = mode === "season";
  const count = isSeason ? filteredSeason.length : filtered.length;
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const safePage = Math.min(page, totalPages);
  const from = (safePage - 1) * pageSize;
  const paginated = filtered.slice(from, from + pageSize);
  const paginatedSeason = filteredSeason.slice(from, from + pageSize);
  const top3 = results.filter((r) => r.rank !== null && r.rank <= 3).slice(0, 3);
  const shownTo = Math.min(from + pageSize, count);
  const isFiltered = category !== ALL || gender !== ALL || query.trim() !== "";

  // Las paradas de la temporada salen del calendario, no de los resultados: si
  // faltan por correrse, el denominador ya las cuenta y nadie llega al bono
  // todavía. Es lo correcto, y la nota bajo la tabla lo explica.
  const totalStops = useMemo(
    () => events.filter((e) => seasonOf(e.date) === season).length,
    [events, season],
  );

  const eventOptions = catalog.map((e) => ({
    value: e.eventId,
    label: `${e.eventName} — ${e.city}`,
  }));
  const seasonOptions = seasons.map((s) => ({ value: s.season, label: s.season }));

  const divisionOptions = isSeason
    ? [ALL, ...(seasonGroup?.divisions ?? [])].map((d) => ({ value: d, label: d }))
    : (event?.divisions ?? []).map((d) => ({
        value: d.division,
        label: `${d.division} (${d.entries})`,
      }));

  const pageOptions = Array.from({ length: totalPages }, (_, i) => ({
    value: String(i + 1),
    label: `Página ${i + 1} de ${totalPages}`,
  }));
  const pagerButton =
    "inline-flex min-h-11 items-center border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink";

  return (
    <div className="min-h-dvh bg-rl-dark text-white">
      {/* Hero */}
      <section className="stay-dark relative overflow-hidden px-6 pb-14 pt-32 md:pt-40">
        <div className="relative z-10 mx-auto max-w-7xl">
          <m.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="mb-4 inline-block text-xs font-bold uppercase tracking-[0.3em]"
            style={{ color: ACCENT_INK }}
          >
            {seasonName(events)}
          </m.span>
          <AnimatedTitle
            as="h1"
            text="RESULTADOS OFICIALES"
            accent={["OFICIALES"]}
            className="text-[clamp(2.6rem,8vw,6rem)] text-white"
          />
          <m.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1], delay: 0.4 }}
            className="mt-6 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg"
          >
            Consulta los rankings y resultados oficiales de runluv® por evento, modalidad y
            categoría, o el acumulado de toda la temporada.
          </m.p>
        </div>
      </section>

      {catalog.length === 0 ? (
        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
          <div className="border border-white/10 p-12 text-center">
            <p className="text-lg text-white/70">Todavía no hay resultados publicados.</p>
            <p className="mt-2 text-sm text-white/70">
              Aparecerán aquí en cuanto termine la primera carrera de la temporada.
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* Filtros */}
          <section
            className="px-4 py-8 sm:px-6 lg:px-8"
            style={{
              borderTop: "1px solid color-mix(in srgb, var(--color-white) 6%, transparent)",
              borderBottom: "1px solid color-mix(in srgb, var(--color-white) 6%, transparent)",
            }}
          >
            <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {seasons.length > 0 && (
                <Select label="Vista" value={mode} onChange={changeMode} options={MODE_OPTIONS} />
              )}
              {isSeason ? (
                <Select
                  label="Temporada"
                  value={season}
                  onChange={changeSeason}
                  options={seasonOptions}
                />
              ) : (
                <Select
                  label="Evento"
                  value={eventId}
                  onChange={changeEvent}
                  options={eventOptions}
                />
              )}
              <Select
                label="Modalidad"
                value={isSeason ? seasonDivision : division}
                onChange={changeDivision}
                options={divisionOptions}
              />
              <Select
                label="Categoría"
                value={category}
                onChange={(v) => {
                  setCategory(v);
                  setPage(1);
                }}
                options={categories}
              />
              <Select
                label="Rama"
                value={gender}
                onChange={(v) => {
                  setGender(v);
                  setPage(1);
                }}
                options={[
                  { value: ALL, label: ALL },
                  { value: "F", label: "Femenil" },
                  { value: "M", label: "Varonil" },
                  { value: "X", label: "Mixto" },
                ]}
              />
              <TextInput
                label="Buscar"
                value={queryInput}
                onChange={setQueryInput}
                placeholder={isSeason ? "Nombre o club" : "Nombre, club o dorsal"}
              />
            </div>
          </section>

          {!loading &&
            (isSeason ? (
              <SeasonPodium top3={standings.slice(0, 3)} season={season} />
            ) : (
              <RankingPodium top3={top3} race={event?.eventName ?? ""} division={division} />
            ))}

          <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              {/* Con 100 por página el total solo no ubica a nadie: hace falta
                  saber qué tramo de la lista se está viendo. */}
              <p className="text-sm text-white/70" aria-live="polite">
                {loading
                  ? "Cargando resultados…"
                  : count === 0
                    ? isSeason
                      ? "0 corredores en la temporada"
                      : "0 resultados"
                    : isSeason
                      ? `Mostrando ${from + 1}–${shownTo} de ${count} ${count === 1 ? "corredor" : "corredores"} en la temporada`
                      : `Mostrando ${from + 1}–${shownTo} de ${count} ${count === 1 ? "resultado" : "resultados"}`}
              </p>
              <div className="w-32">
                <Select
                  label="Por página"
                  value={String(pageSize)}
                  onChange={(v) => {
                    setPageSize(Number(v));
                    setPage(1);
                  }}
                  options={PAGE_SIZES.map(String)}
                />
              </div>
            </div>

            {loading ? (
              <div className="border border-white/10 p-12 text-center text-sm text-white/70">
                Cargando…
              </div>
            ) : isSeason ? (
              <SeasonTable
                standings={paginatedSeason}
                totalStops={totalStops}
                startPos={from + 1}
                season={season}
                onClearFilters={isFiltered ? clearFilters : undefined}
              />
            ) : (
              <ResultsTable
                results={paginated}
                division={division}
                onClearFilters={isFiltered ? clearFilters : undefined}
              />
            )}

            {isSeason && !loading && (
              <p className="mt-4 max-w-3xl text-xs leading-relaxed text-white/60">
                {/* El denominador sale del calendario. Si todavía no hay paradas
                    cargadas se omite en vez de inventar un "de 5" en el copy. */}
                Cuentan tus mejores {SEASON_BEST_OF}
                {totalStops > 0 ? ` de ${totalStops}` : ""} paradas: ganar da 100 puntos y cada
                lugar vale uno menos. Tomar la salida en todas las paradas de la temporada suma{" "}
                {SEASON_PASSPORT_BONUS} puntos de pasaporte, que se otorgan cuando ya se corrieron
                todas. Los corredores se identifican por nombre; si el tuyo aparece partido en dos,
                escríbenos.
              </p>
            )}

            {totalPages > 1 && !loading && (
              <nav
                className="mt-6 flex flex-wrap items-end justify-center gap-2"
                aria-label="Paginación de resultados"
              >
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage(1)}
                  className={pagerButton}
                  aria-label="Ir a la primera página"
                >
                  Primera
                </button>
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage(safePage - 1)}
                  className={pagerButton}
                  aria-label="Página anterior"
                >
                  Anterior
                </button>
                {/* Con 412 resultados y 100 por página, sin salto directo la
                    única navegación posible era ir de una en una. */}
                <div className="w-48">
                  <Select
                    label="Ir a la página"
                    value={String(safePage)}
                    onChange={(v) => setPage(Number(v))}
                    options={pageOptions}
                  />
                </div>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage(safePage + 1)}
                  className={pagerButton}
                  aria-label="Página siguiente"
                >
                  Siguiente
                </button>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage(totalPages)}
                  className={pagerButton}
                  aria-label="Ir a la última página"
                >
                  Última
                </button>
              </nav>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export const Route = createFileRoute("/ranking")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("ranking"),
  // La primera modalidad del evento más reciente viene renderizada del servidor:
  // es lo que busca el 90% de quien entra, y así es indexable.
  loader: async () => {
    // El calendario se pide aparte del catálogo de resultados: ese catálogo solo lista
    // eventos ya corridos, así que al arranque de temporada nombraría la anterior.
    const [catalog, events] = await Promise.all([getResultEvents(), getEvents()]);
    const first = catalog[0];
    const division = first?.divisions[0]?.division;

    // El acumulado también viene del servidor: es una fila por corredor, sale
    // barato, y así el cambio a "Temporada completa" es instantáneo y el
    // contenido queda indexable como el ranking por evento.
    const seasons = seasonsFromCatalog(catalog);
    const [initial, seasonInitial] = await Promise.all([
      first && division
        ? getResults(first.eventId, division).then((results) => ({
            eventId: first.eventId,
            division,
            results,
          }))
        : null,
      seasons[0]
        ? getSeasonStandings({ season: seasons[0].season }).then((standings) => ({
            season: seasons[0].season,
            standings,
          }))
        : null,
    ]);

    return { catalog, initial, events, seasons, seasonInitial };
  },
  head: () => ({
    meta: [
      { title: "Resultados | runluv® — Rankings oficiales" },
      {
        name: "description",
        content:
          "Resultados y rankings oficiales de runluv®. Consulta por evento, modalidad y categoría —La Última Vuelta, Cada Paso Cuenta, 5K y 10K— o el ranking acumulado de la temporada.",
      },
    ],
  }),
  component: RankingPage,
});
