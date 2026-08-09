/**
 * Quiénes se inscribieron a un evento.
 *
 * Incluye descarga en CSV porque el día de la carrera la lista se necesita
 * fuera del navegador — en la mesa de registro, impresa o en otra herramienta.
 *
 * Se abre desde el botón «Inscritos» de la tabla de eventos. Vive dentro de un
 * `<dialog>` nativo: Escape, trampa de foco y retorno al disparador vienen del
 * elemento, no de código nuestro (ver AdminDialog).
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, X } from "lucide-react";
import type { RunluvEvent } from "@/data/events";
import { listOrdersForEvent, ordersToCsv, ORDER_STATUS_LABEL, type EventOrder } from "@/lib/orders";
import { cn } from "@/lib/utils";
import { ACCENT } from "@/lib/theme";
import { AdminDialog } from "./AdminDialog";

const dateFmt = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const statusClass: Record<string, string> = {
  paid: "bg-rl-accent text-black",
  pending: "border border-rl-warning text-rl-warning",
  cancelled: "border border-white/20 text-white/60",
  refunded: "border border-white/20 text-white/60",
};

const COLUMNS = ["Nombre", "Correo", "División", "Categoría", "Boletos", "Estado", "Fecha"];

export function EventOrdersDialog({ event, onClose }: { event: RunluvEvent; onClose: () => void }) {
  const [orders, setOrders] = useState<EventOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const rows = await listOrdersForEvent(event.id);
        if (alive) setOrders(rows);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "No se pudieron cargar.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [event.id]);

  const download = () => {
    // BOM al inicio: sin él, Excel en Windows abre los acentos como basura.
    const blob = new Blob(["﻿" + ordersToCsv(orders)], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inscritos-${event.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV descargado");
  };

  const paidQty = orders.filter((o) => o.status === "paid").reduce((sum, o) => sum + o.qty, 0);

  return (
    <AdminDialog labelledBy="event-orders-title" onRequestClose={onClose}>
      <div className="mx-auto max-w-4xl border border-white/15 bg-rl-surface-canvas p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="event-orders-title"
              className="text-2xl uppercase leading-none text-white sm:text-3xl"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Inscritos — {event.name}
            </h2>
            <p className="mt-2 text-sm text-white/60">
              {loading
                ? "Cargando…"
                : `${orders.length} ${orders.length === 1 ? "orden" : "órdenes"} · ${paidQty} ${paidQty === 1 ? "lugar pagado" : "lugares pagados"}`}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {orders.length > 0 && (
              <button
                type="button"
                onClick={download}
                className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-3 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            )}
            <button
              type="button"
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              onClick={onClose}
              aria-label="Cerrar la lista de inscritos"
              className="inline-flex min-h-11 min-w-11 items-center justify-center border border-white/15 text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="border border-rl-danger/40 bg-rl-danger/10 p-4 text-sm text-rl-danger"
          >
            {error}
          </p>
        ) : loading ? (
          <div className="flex items-center gap-3 border border-white/10 p-8 text-sm text-white/60">
            <Loader2 className="h-4 w-4 animate-spin" />
            Cargando inscritos…
          </div>
        ) : orders.length === 0 ? (
          <p className="border border-white/10 p-10 text-center text-sm text-white/60">
            Todavía no hay inscritos. Las órdenes aparecerán aquí cuando el checkout cobre de verdad
            (Fase 4).
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label={`Inscritos a ${event.name}, tabla desplazable`}
            className="overflow-x-auto border border-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
          >
            <table className="w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">
                Órdenes de inscripción a {event.name}: nombre, correo, división, categoría, boletos,
                estado y fecha.
              </caption>
              <thead>
                <tr style={{ background: ACCENT }}>
                  {COLUMNS.map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-black"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {orders.map((o) => (
                  <tr key={o.id} className="transition-colors duration-150 hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-semibold text-white">{o.name}</td>
                    <td className="px-4 py-3 text-white/70">{o.email}</td>
                    <td className="px-4 py-3 text-white/70">{o.division ?? "—"}</td>
                    <td className="px-4 py-3 text-white/70">{o.category ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums text-white/70">{o.qty}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-block px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest",
                          statusClass[o.status],
                        )}
                      >
                        {ORDER_STATUS_LABEL[o.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-white/60">
                      {dateFmt.format(new Date(o.createdAt))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminDialog>
  );
}
