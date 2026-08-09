/**
 * Tabla de eventos de /admin: alta, edición, inscritos, destacado, agotado y
 * borrado.
 *
 * Toda mutación termina en `onRefresh()` — una relectura de la tabla — en vez de
 * parchear el estado local. Es una lista de seis filas: el viaje extra no se
 * nota, y evita que el panel muestre un estado que la base no confirmó (un
 * trigger, una policy o el índice de "un solo destacado" pueden cambiar el
 * resultado de lo que se pidió).
 *
 * DECISIÓN PENDIENTE DEL CLIENTE: no hay breakpoints propios. Aún no se decide
 * si el panel es sólo de escritorio; mientras tanto la tabla vive dentro de un
 * contenedor con scroll horizontal propio, así que en móvil se puede usar
 * aunque no esté rediseñada. No añadir un layout de tarjetas hasta tener esa
 * decisión.
 */
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ClipboardList, Loader2, Pencil, Plus, RefreshCw, Star } from "lucide-react";
import type { RunluvEvent } from "@/data/events";
import { deleteEvent, SEASON_PASS_ID, setFeaturedEvent, updateEventFlags } from "@/lib/events";
import { DbError } from "@/lib/db";
import { cn } from "@/lib/utils";
import { ACCENT } from "@/lib/theme";
import { EventForm } from "./EventForm";
import { EventOrdersDialog } from "./EventOrdersDialog";
import { ConfirmDelete } from "./ConfirmDelete";

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function MonthDate({ dateStr }: { dateStr: string }) {
  const d = new Date(dateStr + "T00:00:00");
  return (
    <span className="tabular-nums text-white/70">
      {d.getDate()} {MONTHS[d.getMonth()]} {d.getFullYear()}
    </span>
  );
}

const iconButton =
  "inline-flex min-h-11 min-w-11 items-center justify-center border border-white/15 text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white active:scale-[0.94] disabled:pointer-events-none disabled:opacity-30";

const COLUMNS = ["Evento", "Fecha", "Ciudad", "Cupo", "Estado", "Acciones"];

export function EventsPanel({
  events,
  loading,
  error,
  onRefresh,
}: {
  events: RunluvEvent[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  // null = cerrado; { event: null } = alta; { event } = edición.
  const [editing, setEditing] = useState<{ event: RunluvEvent | null } | null>(null);
  const [orders, setOrders] = useState<RunluvEvent | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (id: string, action: () => Promise<void>, ok: string) => {
    setBusyId(id);
    try {
      await action();
      toast.success(ok);
      onRefresh();
    } catch (e) {
      toast.error(e instanceof DbError ? e.message : "La operación falló.");
    } finally {
      setBusyId(null);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-start gap-4 border border-rl-danger/40 bg-rl-danger/10 p-6">
        <p role="alert" className="flex items-center gap-2 text-sm text-rl-danger">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Reintentar
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 border border-white/10 p-8 text-sm text-white/60">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Cargando eventos…
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/60">
          {events.length} {events.length === 1 ? "evento" : "eventos"} en la base
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white active:scale-[0.96]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => setEditing({ event: null })}
            className="inline-flex min-h-11 items-center gap-2 border border-rl-accent-ink bg-rl-accent px-4 text-xs font-bold uppercase tracking-widest text-black active:scale-[0.96]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Nuevo evento
          </button>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Eventos, tabla desplazable"
        className="overflow-x-auto border border-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
      >
        <table className="w-full min-w-[860px] text-left text-sm">
          <caption className="sr-only">
            Eventos en la base: nombre, fecha, ciudad, cupo restante, estado y acciones.
          </caption>
          <thead>
            <tr style={{ background: ACCENT }}>
              {COLUMNS.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className={cn(
                    "px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-black",
                    h === "Acciones" && "text-right",
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {events.map((e) => {
              const isPass = e.id === SEASON_PASS_ID;
              const busy = busyId === e.id;

              return (
                <tr key={e.id} className="transition-colors duration-150 hover:bg-white/[0.03]">
                  <td className="px-4 py-3.5">
                    <span className="font-semibold text-white">{e.name}</span>
                    {isPass && (
                      <span className="ml-2 border border-white/20 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-widest text-white/70">
                        Pase
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <MonthDate dateStr={e.date} />
                  </td>
                  <td className="px-4 py-3.5 text-white/70">{e.city}</td>
                  <td className="px-4 py-3.5 tabular-nums text-white/70">{e.spotsLeft ?? "—"}</td>
                  <td className="px-4 py-3.5">
                    {e.soldOut ? (
                      <span className="inline-block border border-rl-danger px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest text-rl-danger">
                        Agotado
                      </span>
                    ) : e.featured ? (
                      <span
                        className="inline-block px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest text-black"
                        style={{ background: ACCENT }}
                      >
                        Destacado
                      </span>
                    ) : (
                      <span className="text-xs text-white/60">Activo</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {/* La lista de inscritos es la tarea más frecuente del día
                          de carrera: vive en la fila, no escondida en la ficha. */}
                      <button
                        type="button"
                        onClick={() => setOrders(e)}
                        aria-label={`Ver inscritos de ${e.name}`}
                        className={cn(
                          iconButton,
                          "gap-2 px-3 text-xs font-bold uppercase tracking-widest",
                        )}
                      >
                        <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                        Inscritos
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing({ event: e })}
                        aria-label={`Editar ${e.name}`}
                        className={iconButton}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        // El pase de temporada no es una parada del calendario:
                        // destacarlo no tendría dónde renderizarse.
                        disabled={busy || isPass || e.featured}
                        onClick={() =>
                          void run(e.id, () => setFeaturedEvent(e.id), `${e.name} destacado`)
                        }
                        aria-label={`Destacar ${e.name}`}
                        className={cn(
                          iconButton,
                          "hover:border-rl-accent-ink hover:text-rl-accent-ink",
                        )}
                      >
                        <Star
                          className="h-4 w-4"
                          aria-hidden="true"
                          fill={e.featured ? "currentColor" : "none"}
                        />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void run(
                            e.id,
                            () => updateEventFlags(e.id, { soldOut: !e.soldOut }),
                            e.soldOut ? `${e.name} reabierto` : `${e.name} marcado agotado`,
                          )
                        }
                        aria-label={e.soldOut ? `Reabrir ${e.name}` : `Agotar ${e.name}`}
                        className={cn(
                          iconButton,
                          "px-3 text-xs font-bold uppercase tracking-widest",
                        )}
                      >
                        {e.soldOut ? "Reabrir" : "Agotar"}
                      </button>
                      <ConfirmDelete
                        label={`Eliminar ${e.name}`}
                        question={`¿Eliminar ${e.name}?`}
                        busy={busy}
                        onConfirm={() =>
                          void run(e.id, () => deleteEvent(e.id), `${e.name} eliminado`)
                        }
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {events.length === 0 && (
        <p className="border border-t-0 border-white/10 p-8 text-center text-sm text-white/60">
          Todavía no hay eventos. Crea el primero con «Nuevo evento».
        </p>
      )}

      {editing && (
        <EventForm
          event={editing.event}
          kind={editing.event?.id === SEASON_PASS_ID ? "season_pass" : "race"}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onRefresh();
          }}
        />
      )}

      {orders && <EventOrdersDialog event={orders} onClose={() => setOrders(null)} />}
    </>
  );
}
