/**
 * Lecturas que solo existen para el panel.
 *
 * Ambas pasan por funciones `security definer` de Postgres en vez de consultar
 * tablas: `auth.users` no está expuesta a PostgREST (guarda hashes y tokens), y
 * las cifras necesitan contar filas que el navegador no debería poder recorrer.
 * La función verifica el rol y devuelve solo las columnas elegidas.
 */
import { requireClient, translateDbError } from "./db";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
  races: number;
}

export interface AdminStats {
  events: number;
  users: number;
  registrations: number;
  revenue: number;
  leads: number;
}

interface AdminUserRow {
  id: string;
  // Nullable en la respuesta: desde que hay cuentas de solo-teléfono, un usuario
  // puede no tener correo. Se normaliza abajo para que el panel nunca haga
  // `.toLowerCase()` sobre undefined.
  email: string | null;
  name: string | null;
  role: string;
  created_at: string;
  races: number;
}

export async function adminUsers(): Promise<AdminUser[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase.rpc("admin_users");
  if (error) throw translateDbError(error);

  return (data as AdminUserRow[]).map((r) => ({
    id: r.id,
    email: r.email ?? "",
    name: r.name?.trim() || "Corredor",
    role: r.role,
    createdAt: r.created_at,
    races: Number(r.races),
  }));
}

export async function adminStats(): Promise<AdminStats> {
  const supabase = await requireClient();
  const { data, error } = await supabase.rpc("admin_stats");
  if (error) throw translateDbError(error);

  const raw = data as Record<string, number | string>;
  // `revenue` viaja como string cuando Postgres lo devuelve como numeric: sumar
  // dinero en float sería el error clásico, pero aquí solo se formatea.
  return {
    events: Number(raw.events ?? 0),
    users: Number(raw.users ?? 0),
    registrations: Number(raw.registrations ?? 0),
    revenue: Number(raw.revenue ?? 0),
    leads: Number(raw.leads ?? 0),
  };
}
