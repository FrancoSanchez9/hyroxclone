/**
 * Tabla de resultados. Las columnas se adaptan a la modalidad: la de "marca"
 * es Tiempo, Vueltas o Distancia según cómo se gane esa división.
 *
 * En móvil se convierte en tarjetas — una tabla de siete columnas dentro de un
 * scroll horizontal es ilegible justo donde más se consulta un ranking: el
 * teléfono, el mismo día de la carrera.
 */
import { Fragment, useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { Flag } from "./Flag";
import {
  displayName,
  formatMetric,
  formatTime,
  modalityOf,
  STATUS_LABEL,
  type RaceResult,
} from "@/lib/results";
import { cn } from "@/lib/utils";
import { ACCENT, ACCENT_INK } from "@/lib/theme";

function RankBadge({ rank }: { rank: number | null }) {
  if (rank === null)
    return (
      <span className="text-white/60">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Sin posición</span>
      </span>
    );
  const podium = rank <= 3;
  return (
    <span
      className={cn("tabular-nums font-bold", podium ? "text-black px-2 py-0.5" : "text-white/80")}
      style={podium ? { background: ACCENT } : undefined}
    >
      {rank}
    </span>
  );
}

function Splits({ splits, label }: { splits: { lap: number; seconds: number }[]; label: string }) {
  return (
    <div role="region" aria-label={label} className="flex flex-wrap gap-2 py-3">
      {splits.map((s) => (
        <div key={s.lap} className="border border-white/10 px-3 py-1.5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
            Vuelta {s.lap}
          </p>
          <p className="tabular-nums text-sm text-white/80">{formatTime(s.seconds)}</p>
        </div>
      ))}
    </div>
  );
}

export function ResultsTable({
  results,
  division,
  onClearFilters,
}: {
  results: RaceResult[];
  division: string;
  /** Sin esto el vacío es un callejón: el filtro que lo produjo queda a seis controles de distancia. */
  onClearFilters?: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const spec = modalityOf(division);
  const openResult = results.find((r) => r.id === open) ?? null;
  const caption = `Resultados de ${division}`;

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 border border-white/10 p-12 text-center">
        <p className="text-sm text-white/70">Ningún resultado coincide con los filtros.</p>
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
      {/* Los parciales se despliegan dentro de la tabla: sin esto el subárbol
          cambia y quien usa lector de pantalla no se entera de nada. */}
      <p aria-live="polite" className="sr-only">
        {openResult ? `Parciales de ${displayName(openResult)} desplegados` : ""}
      </p>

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
            {caption}. Posición, dorsal, participante, categoría, club y {spec.column}.
          </caption>
          <thead>
            <tr>
              {["Pos", "Dorsal", "Participante", "Categoría", "Club", spec.column, ""].map(
                (h, i) => (
                  <th
                    key={h || `acciones-${i}`}
                    scope="col"
                    className="sticky top-0 z-10 px-4 py-3 text-xs font-bold uppercase tracking-widest text-black"
                    style={{ background: ACCENT }}
                  >
                    {h || <span className="sr-only">Parciales</span>}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {results.map((r) => {
              const expandable = (r.splits?.length ?? 0) > 0;
              const isOpen = open === r.id;

              return (
                <Fragment key={r.id}>
                  <tr
                    className={cn(
                      "transition-colors duration-150 hover:bg-white/[0.03]",
                      // No abandonado a 3.77:1 — el estado se lee en la columna
                      // de marca, no bajando el contraste de toda la fila.
                      r.status !== "finished" && "text-white/60",
                    )}
                  >
                    <td className="px-4 py-3">
                      <RankBadge rank={r.rank} />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-white/70">{r.bib ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-white">{displayName(r)}</span>
                      {r.nationality && (
                        <Flag
                          code={r.nationality.slice(0, 2).toLowerCase()}
                          label={r.nationality}
                          className="ml-2 align-middle"
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 text-white/70">{r.category ?? "—"}</td>
                    <td className="px-4 py-3 text-white/70">{r.club ?? "—"}</td>
                    <td
                      className="px-4 py-3 tabular-nums font-semibold"
                      style={{ color: r.status === "finished" ? ACCENT_INK : undefined }}
                    >
                      {formatMetric(r, division)}
                      {r.status === "dnf" && r.eliminatedLap && (
                        <span className="ml-2 text-xs font-normal text-white/60">
                          vuelta {r.eliminatedLap}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {expandable && (
                        <button
                          type="button"
                          onClick={() => setOpen(isOpen ? null : r.id)}
                          aria-expanded={isOpen}
                          aria-label={`Ver parciales de ${displayName(r)}`}
                          className="inline-flex h-11 w-11 items-center justify-center border border-white/15 text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
                        >
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              "h-3.5 w-3.5 transition-transform duration-200",
                              isOpen && "rotate-180",
                            )}
                          />
                        </button>
                      )}
                    </td>
                  </tr>
                  {isOpen && r.splits && (
                    <tr>
                      <td colSpan={7} className="bg-white/[0.02] px-4">
                        <Splits splits={r.splits} label={`Parciales de ${displayName(r)}`} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Móvil ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 md:hidden">
        {results.map((r) => {
          const expandable = (r.splits?.length ?? 0) > 0;
          const isOpen = open === r.id;

          return (
            <article key={r.id} className="border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-start gap-3">
                <div className="pt-0.5">
                  <RankBadge rank={r.rank} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">
                    {displayName(r)}
                    {r.nationality && (
                      <Flag
                        code={r.nationality.slice(0, 2).toLowerCase()}
                        label={r.nationality}
                        className="ml-2 align-middle"
                      />
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-white/60">
                    {[r.bib ? `#${r.bib}` : null, r.category, r.club].filter(Boolean).join(" · ") ||
                      "—"}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className="tabular-nums font-bold"
                    style={{ color: r.status === "finished" ? ACCENT_INK : undefined }}
                  >
                    {formatMetric(r, division)}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                    {r.status === "finished" ? spec.column : STATUS_LABEL[r.status]}
                  </p>
                </div>
              </div>

              {expandable && (
                <>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : r.id)}
                    aria-expanded={isOpen}
                    aria-label={`Ver parciales de ${displayName(r)}`}
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
                  >
                    Parciales
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "h-3 w-3 transition-transform duration-200",
                        isOpen && "rotate-180",
                      )}
                    />
                  </button>
                  {isOpen && r.splits && (
                    <Splits splits={r.splits} label={`Parciales de ${displayName(r)}`} />
                  )}
                </>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
