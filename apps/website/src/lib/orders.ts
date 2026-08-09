/**
 * Inscripciones por evento, para el panel.
 *
 * Hoy `orders` está vacía porque el checkout todavía no cobra (Fase 4). Todo
 * esto marcará 0 hasta entonces — pero deja el panel listo para el día que la
 * primera venta entre, sin tener que volver a tocarlo.
 */
import { requireClient, translateDbError } from "./db";

export interface EventRegistrations {
  paidOrders: number;
  paidQty: number;
  pendingOrders: number;
  revenue: number;
}

interface RegistrationRow {
  event_id: string;
  paid_orders: number;
  paid_qty: number;
  pending_orders: number;
  revenue: number;
}

/** Mapa `event_id → totales`. Los eventos sin órdenes no aparecen. */
export async function getRegistrationsByEvent(): Promise<Record<string, EventRegistrations>> {
  const supabase = await requireClient();
  const { data, error } = await supabase.rpc("admin_event_registrations");
  if (error) throw translateDbError(error);

  return Object.fromEntries(
    (data as RegistrationRow[]).map((r) => [
      r.event_id,
      {
        paidOrders: Number(r.paid_orders),
        paidQty: Number(r.paid_qty),
        pendingOrders: Number(r.pending_orders),
        revenue: Number(r.revenue),
      },
    ]),
  );
}

export type OrderStatus = "pending" | "paid" | "cancelled" | "refunded";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pendiente",
  paid: "Pagada",
  cancelled: "Cancelada",
  refunded: "Reembolsada",
};

export interface EventOrder {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  division: string | null;
  category: string | null;
  qty: number;
  tierLabel: string | null;
  total: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
}

interface OrderRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  division: string | null;
  category: string | null;
  qty: number;
  tier_label: string | null;
  total: number;
  currency: string;
  status: OrderStatus;
  created_at: string;
  paid_at: string | null;
}

/**
 * Quiénes se inscribieron a un evento. No necesita RPC: el RLS de `orders` ya
 * deja leer al admin (`user_id = auth.uid() or is_admin()`).
 */
export async function listOrdersForEvent(eventId: string): Promise<EventOrder[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, name, email, phone, division, category, qty, tier_label, total, currency, status, created_at, paid_at",
    )
    .eq("event_id", eventId)
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) throw translateDbError(error);

  return (data as OrderRow[]).map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    division: r.division,
    category: r.category,
    qty: r.qty,
    tierLabel: r.tier_label,
    total: Number(r.total),
    currency: r.currency,
    status: r.status,
    createdAt: r.created_at,
    paidAt: r.paid_at,
  }));
}

/** CSV de la lista de inscritos — lo que se le pasa al staff el día del evento. */
export function ordersToCsv(orders: EventOrder[]): string {
  const head = [
    "nombre",
    "correo",
    "telefono",
    "division",
    "categoria",
    "boletos",
    "tarifa",
    "total",
    "moneda",
    "estado",
    "fecha",
  ];
  // Comillas dobles escapadas: un nombre con coma parte la fila si no.
  const cell = (v: string | number | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;

  const rows = orders.map((o) =>
    [
      o.name,
      o.email,
      o.phone,
      o.division,
      o.category,
      o.qty,
      o.tierLabel,
      o.total,
      o.currency,
      ORDER_STATUS_LABEL[o.status],
      o.createdAt.slice(0, 10),
    ]
      .map(cell)
      .join(","),
  );

  return [head.join(","), ...rows].join("\n");
}
