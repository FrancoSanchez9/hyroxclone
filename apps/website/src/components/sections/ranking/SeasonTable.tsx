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
import type { SeasonStanding } from "@/lib/results";
import { cn } from "@/lib/utils";
import { ACCENT, ACCENT_INK } from "@/lib/theme";

function PosBadge({ pos }: { pos: number }) {
  const podium = pos <= 3;
  return (
    <span
      className={cn("tabular-nums font-bold", podium ? "text-black px-2 py-0.5" : "text-white/60")}
      style={podium ? { background: ACCENT } : undefined}
    >
      {pos}
    </span>
  );
}

/** El sello solo aparece con el bono pagado: es el único indicador de pasaporte completo. */
function Passport() {
  return (
    <span
      className="ml-2 border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest"
      style={{ borderColor: ACCENT_INK, color: ACCENT_INK }}
      title="Pasaporte completo: tomó la salida en las cinco paradas"
    >
      Pasaporte
    </span>
  );
}

export function SeasonTable({
  standings,
  totalStops,
  startPos,
}: {
  standings: SeasonStanding[];
  totalStops: number;
  /** Posición de la primera fila: la lista llega paginada, no desde el 1. */
  startPos: number;
}) {
  if (standings.length === 0) {
    return (
      <p className="border border-white/10 p-12 text-center text-sm text-white/40">
        Ningún corredor coincide con los filtros.
      </p>
    );
  }

  return (
    <>
      {/* ── Escritorio ────────────────────────────────────────────────── */}
      <div className="hidden overflow-x-auto border border-white/10 md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr style={{ background: ACCENT }}>
              {["Pos", "Corredor", "Club", "Paradas", "Mejor puesto", "Puntos"].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-black"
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
                  {s.bonus > 0 && <Passport />}
                </td>
                <td className="px-4 py-3 text-white/50">{s.club ?? "—"}</td>
                <td className="px-4 py-3 tabular-nums text-white/60">
                  {s.eventsRun}
                  {totalStops > 0 && <span className="text-white/30">/{totalStops}</span>}
                </td>
                <td className="px-4 py-3 tabular-nums text-white/60">{s.bestRank ?? "—"}</td>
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
                <p className="mt-0.5 text-xs text-white/45">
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
                <p className="text-[10px] uppercase tracking-widest text-white/30">Puntos</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
