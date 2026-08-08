/**
 * Quiénes se inscribieron a un evento.
 *
 * Incluye descarga en CSV porque el día de la carrera la lista se necesita
 * fuera del navegador — en la mesa de registro, impresa o en otra herramienta.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, X } from "lucide-react";
import type { RunluvEvent } from "@/data/events";
import { listOrdersForEvent, ordersToCsv, ORDER_STATUS_LABEL, type EventOrder } from "@/lib/orders";
import { cn } from "@/lib/utils";
import { ACCENT } from "@/lib/theme";

const dateFmt = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const statusClass: Record<string, string> = {
  paid: "bg-rl-accent text-black",
  pending: "border border-amber-400/40 text-amber-300",
  cancelled: "border border-white/20 text-white/40",
  refunded: "border border-white/20 text-white/40",
};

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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-8">
      <div className="mx-auto max-w-4xl border border-white/15 bg-rl-surface-canvas p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-2xl uppercase leading-none text-white sm:text-3xl"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Inscritos — {event.name}
            </h2>
            <p className="mt-2 text-sm text-white/50">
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
                className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="border border-white/15 p-2 text-white/50 transition-colors duration-150 hover:border-white/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error ? (
          <p className="border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">{error}</p>
        ) : loading ? (
          <div className="flex items-center gap-3 border border-white/10 p-8 text-sm text-white/50">
            <Loader2 className="h-4 w-4 animate-spin" />
            Cargando inscritos…
          </div>
        ) : orders.length === 0 ? (
          <p className="border border-white/10 p-10 text-center text-sm text-white/40">
            Todavía no hay inscritos. Las órdenes aparecerán aquí cuando el checkout cobre de verdad
            (Fase 4).
          </p>
        ) : (
          <div className="overflow-x-auto border border-white/10">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr style={{ background: ACCENT }}>
                  {["Nombre", "Correo", "División", "Categoría", "Boletos", "Estado", "Fecha"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-black"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {orders.map((o) => (
                  <tr key={o.id} className="transition-colors duration-150 hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-semibold text-white">{o.name}</td>
                    <td className="px-4 py-3 text-white/60">{o.email}</td>
                    <td className="px-4 py-3 text-white/60">{o.division ?? "—"}</td>
                    <td className="px-4 py-3 text-white/60">{o.category ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums text-white/60">{o.qty}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest",
                          statusClass[o.status],
                        )}
                      >
                        {ORDER_STATUS_LABEL[o.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-white/50">
                      {dateFmt.format(new Date(o.createdAt))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
