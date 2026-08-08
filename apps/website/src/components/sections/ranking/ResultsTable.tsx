/**
 * Tabla de resultados. Las columnas se adaptan a la modalidad: la de "marca"
 * es Tiempo, Vueltas o Distancia según cómo se gane esa división.
 *
 * En móvil se convierte en tarjetas — una tabla de siete columnas dentro de un
 * scroll horizontal es ilegible justo donde más se consulta un ranking: el
 * teléfono, el mismo día de la carrera.
 */
import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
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
  if (rank === null) return <span className="text-white/30">—</span>;
  const podium = rank <= 3;
  return (
    <span
      className={cn("tabular-nums font-bold", podium ? "text-black px-2 py-0.5" : "text-white/60")}
      style={podium ? { background: ACCENT } : undefined}
    >
      {rank}
    </span>
  );
}

function Splits({ splits }: { splits: { lap: number; seconds: number }[] }) {
  return (
    <div className="flex flex-wrap gap-2 py-3">
      {splits.map((s) => (
        <div key={s.lap} className="border border-white/10 px-3 py-1.5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/35">
            Vuelta {s.lap}
          </p>
          <p className="tabular-nums text-sm text-white/80">{formatTime(s.seconds)}</p>
        </div>
      ))}
    </div>
  );
}

export function ResultsTable({ results, division }: { results: RaceResult[]; division: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const spec = modalityOf(division);

  if (results.length === 0) {
    return (
      <p className="border border-white/10 p-12 text-center text-sm text-white/40">
        Ningún resultado coincide con los filtros.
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
              {["Pos", "Dorsal", "Participante", "Categoría", "Club", spec.column, ""].map((h) => (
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
            {results.map((r) => {
              const expandable = (r.splits?.length ?? 0) > 0;
              const isOpen = open === r.id;

              return (
                <Fragment key={r.id}>
                  <tr
                    className={cn(
                      "transition-colors duration-150 hover:bg-white/[0.03]",
                      r.status !== "finished" && "text-white/40",
                    )}
                  >
                    <td className="px-4 py-3">
                      <RankBadge rank={r.rank} />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-white/50">{r.bib ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-white">{displayName(r)}</span>
                      {r.nationality && (
                        <Flag
                          code={r.nationality.slice(0, 2).toLowerCase()}
                          className="ml-2 align-middle"
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 text-white/60">{r.category ?? "—"}</td>
                    <td className="px-4 py-3 text-white/50">{r.club ?? "—"}</td>
                    <td
                      className="px-4 py-3 tabular-nums font-semibold"
                      style={{ color: r.status === "finished" ? ACCENT_INK : undefined }}
                    >
                      {formatMetric(r, division)}
                      {r.status === "dnf" && r.eliminatedLap && (
                        <span className="ml-2 text-xs font-normal text-white/40">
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
                          className="inline-flex h-9 w-9 items-center justify-center border border-white/15 text-white/50 transition-colors duration-150 hover:border-white/50 hover:text-white"
                        >
                          <ChevronDown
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
                        <Splits splits={r.splits} />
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
                  <p className="font-semibold text-white">{displayName(r)}</p>
                  <p className="mt-0.5 text-xs text-white/45">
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
                  <p className="text-[10px] uppercase tracking-widest text-white/30">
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
                    className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-white/40 transition-colors duration-150 hover:text-white"
                  >
                    Parciales
                    <ChevronDown
                      className={cn(
                        "h-3 w-3 transition-transform duration-200",
                        isOpen && "rotate-180",
                      )}
                    />
                  </button>
                  {isOpen && r.splits && <Splits splits={r.splits} />}
                </>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
