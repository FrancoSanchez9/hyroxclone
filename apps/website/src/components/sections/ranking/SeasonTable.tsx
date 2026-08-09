/**
 * Tabla del acumulado de temporada.
 *
 * No reutiliza `ResultsTable` porque su unidad es una marca de un evento
 * —tiempo, vueltas o distancia, con parciales desplegables— y aquí la unidad es
 * un total de puntos a lo largo de la temporada: ninguna columna coincide.
 *
 * Móvil en tarjetas por lo mismo que la otra tabla: un ranking se consulta desde
 * el teléfono, y siete columnas en scroll horizontal ahí son ilegibles.
 */
import { RotateCcw } from "lucide-react";
import type { SeasonStanding } from "@/lib/results";
import { cn } from "@/lib/utils";
import { ACCENT, ACCENT_INK } from "@/lib/theme";

function PosBadge({ pos }: { pos: number }) {
  const podium = pos <= 3;
  return (
    <span
      className={cn("tabular-nums font-bold", podium ? "text-black px-2 py-0.5" : "text-white/80")}
      style={podium ? { background: ACCENT } : undefined}
    >
      {pos}
    </span>
  );
}

/**
 * El sello solo aparece con el bono pagado: es el único indicador de pasaporte
 * completo. El número de paradas viene del calendario (`totalStops`), no escrito
 * a mano: decía "las cinco paradas" aunque la temporada tuviera otra cifra.
 */
function Passport({ totalStops }: { totalStops: number }) {
  return (
    <span
      className="ml-2 border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest"
      style={{ borderColor: ACCENT_INK, color: ACCENT_INK }}
      title={
        totalStops > 0
          ? `Pasaporte completo: tomó la salida en las ${totalStops} paradas`
          : "Pasaporte completo: tomó la salida en todas las paradas"
      }
    >
      Pasaporte
    </span>
  );
}

export function SeasonTable({
  standings,
  totalStops,
  startPos,
  season,
  onClearFilters,
}: {
  standings: SeasonStanding[];
  totalStops: number;
  /** Posición de la primera fila: la lista llega paginada, no desde el 1. */
  startPos: number;
  season: string;
  /** Sin esto el vacío es un callejón: el filtro que lo produjo queda lejos. */
  onClearFilters?: () => void;
}) {
  const caption = `Acumulado de la temporada ${season}`;

  if (standings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 border border-white/10 p-12 text-center">
        <p className="text-sm text-white/70">Ningún corredor coincide con los filtros.</p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex min-h-11 items-center gap-2 border border-white/25 px-5 text-xs font-bold uppercase tracking-widest text-white/80 transition-colors duration-150 hover:border-white/60 hover:text-white active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Limpiar filtros
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      {/* ── Escritorio ────────────────────────────────────────────────── */}
      {/* `max-h` + scroll propio: es lo que permite que el encabezado quede fijo.
          Con hasta 100 filas por página, a la 15 ya nadie recuerda las columnas. */}
      <div
        className="hidden max-h-[75vh] overflow-auto border border-white/10 md:block"
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <table className="w-full min-w-[760px] text-left text-sm">
          <caption className="sr-only">
            {caption}. Posición, corredor, club, paradas corridas, mejor puesto y puntos.
          </caption>
          <thead>
            <tr>
              {["Pos", "Corredor", "Club", "Paradas", "Mejor puesto", "Puntos"].map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="sticky top-0 z-10 px-4 py-3 text-xs font-bold uppercase tracking-widest text-black"
                  style={{ background: ACCENT }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {standings.map((s, i) => (
              <tr
                key={s.personKey}
                className="transition-colors duration-150 hover:bg-white/[0.03]"
              >
                <td className="px-4 py-3">
                  <PosBadge pos={startPos + i} />
                </td>
                <td className="px-4 py-3">
                  <span className="font-semibold text-white">{s.name}</span>
                  {s.bonus > 0 && <Passport totalStops={totalStops} />}
                </td>
                <td className="px-4 py-3 text-white/70">{s.club ?? "—"}</td>
                <td className="px-4 py-3 tabular-nums text-white/70">
                  {s.eventsRun}
                  {totalStops > 0 && <span className="text-white/60">/{totalStops}</span>}
                </td>
                <td className="px-4 py-3 tabular-nums text-white/70">{s.bestRank ?? "—"}</td>
                <td
                  className="px-4 py-3 tabular-nums font-semibold"
                  style={{ color: ACCENT_INK }}
                  title={
                    s.bonus > 0
                      ? `${s.basePoints} de sus mejores ${s.countedEvents} paradas + ${s.bonus} de pasaporte`
                      : `Suma de sus mejores ${s.countedEvents} paradas`
                  }
                >
                  {s.totalPoints}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Móvil ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 md:hidden">
        {standings.map((s, i) => (
          <article key={s.personKey} className="border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-start gap-3">
              <div className="pt-0.5">
                <PosBadge pos={startPos + i} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white">{s.name}</p>
                <p className="mt-0.5 text-xs text-white/60">
                  {[
                    totalStops > 0
                      ? `${s.eventsRun}/${totalStops} paradas`
                      : `${s.eventsRun} paradas`,
                    s.bestRank !== null ? `mejor ${s.bestRank}º` : null,
                    s.club,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {s.bonus > 0 && (
                  <p
                    className="mt-1 text-[10px] font-bold uppercase tracking-widest"
                    style={{ color: ACCENT_INK }}
                  >
                    Pasaporte completo
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right">
                <p className="tabular-nums font-bold" style={{ color: ACCENT_INK }}>
                  {s.totalPoints}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                  Puntos
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
