/**
 * Tabla de eventos de /admin: alta, edición, destacado, agotado y borrado.
 *
 * Toda mutación termina en `onRefresh()` — una relectura de la tabla — en vez de
 * parchear el estado local. Es una lista de seis filas: el viaje extra no se
 * nota, y evita que el panel muestre un estado que la base no confirmó (un
 * trigger, una policy o el índice de "un solo destacado" pueden cambiar el
 * resultado de lo que se pidió).
 */
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Pencil, Plus, RefreshCw, Star, Trash2 } from "lucide-react";
import type { RunluvEvent } from "@/data/events";
import { deleteEvent, SEASON_PASS_ID, setFeaturedEvent, updateEventFlags } from "@/lib/events";
import { DbError } from "@/lib/db";
import { cn } from "@/lib/utils";
import { ACCENT, ACCENT_INK } from "@/lib/theme";
import { EventForm } from "./EventForm";

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function MonthDate({ dateStr }: { dateStr: string }) {
  const d = new Date(dateStr + "T00:00:00");
  return (
    <span className="tabular-nums text-white/60">
      {d.getDate()} {MONTHS[d.getMonth()]} {d.getFullYear()}
    </span>
  );
}

const iconButton =
  "border border-white/15 p-2 text-white/50 transition-colors duration-150 hover:border-white/50 hover:text-white active:scale-[0.94] disabled:pointer-events-none disabled:opacity-30";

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
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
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
      setConfirmDelete(null);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-start gap-4 border border-red-500/30 bg-red-500/5 p-6">
        <p className="flex items-center gap-2 text-sm text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reintentar
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 border border-white/10 p-8 text-sm text-white/50">
        <Loader2 className="h-4 w-4 animate-spin" />
        Cargando eventos…
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/50">
          {events.length} {events.length === 1 ? "evento" : "eventos"} en la base
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white active:scale-[0.96]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => setEditing({ event: null })}
            className="inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-black active:scale-[0.96]"
            style={{ background: ACCENT_INK, borderColor: ACCENT_INK }}
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo evento
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-white/10">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr style={{ background: ACCENT }}>
              {["Evento", "Fecha", "Ciudad", "Cupo", "Estado", ""].map((h) => (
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
            {events.map((e) => {
              const isPass = e.id === SEASON_PASS_ID;
              const busy = busyId === e.id;

              return (
                <tr key={e.id} className="transition-colors duration-150 hover:bg-white/[0.03]">
                  <td className="px-4 py-3.5">
                    <span className="font-semibold text-white">{e.name}</span>
                    {isPass && (
                      <span className="ml-2 border border-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white/50">
                        Pase
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <MonthDate dateStr={e.date} />
                  </td>
                  <td className="px-4 py-3.5 text-white/60">{e.city}</td>
                  <td className="px-4 py-3.5 tabular-nums text-white/60">{e.spotsLeft ?? "—"}</td>
                  <td className="px-4 py-3.5">
                    {e.soldOut ? (
                      <span className="border border-red-500/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-red-300">
                        Agotado
                      </span>
                    ) : e.featured ? (
                      <span
                        className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-black"
                        style={{ background: ACCENT }}
                      >
                        Destacado
                      </span>
                    ) : (
                      <span className="text-xs text-white/50">Activo</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    {confirmDelete === e.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xs text-white/60">¿Eliminar?</span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(e.id, () => deleteEvent(e.id), `${e.name} eliminado`)
                          }
                          className="border border-red-500/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-red-300 transition-colors duration-150 hover:bg-red-500/10 disabled:opacity-40"
                        >
                          {busy ? "…" : "Sí"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="border border-white/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:text-white"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditing({ event: e })}
                          aria-label={`Editar ${e.name}`}
                          className={iconButton}
                        >
                          <Pencil className="h-3.5 w-3.5" />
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
                            className="h-3.5 w-3.5"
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
                          className={cn(iconButton, "px-2.5 text-[11px] font-bold")}
                        >
                          {e.soldOut ? "Reabrir" : "Agotar"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDelete(e.id)}
                          aria-label={`Eliminar ${e.name}`}
                          className={cn(iconButton, "hover:border-red-500/60 hover:text-red-400")}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {events.length === 0 && (
        <p className="border border-t-0 border-white/10 p-8 text-center text-sm text-white/40">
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
    </>
  );
}
