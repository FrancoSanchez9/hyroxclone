/**
 * Piezas compartidas por los módulos que escriben en Supabase.
 *
 * El objetivo es que el panel nunca muestre un código de Postgres crudo: cada
 * error que el admin puede provocar tiene una causa concreta y una acción
 * concreta, y son las mismas para eventos, secciones y reportes.
 */
import { getSupabase } from "./supabase";

export class DbError extends Error {}

interface PostgrestLikeError {
  code?: string;
  message: string;
}

/**
 * `42501` es RLS o un `revoke` rechazando: casi siempre significa que la sesión
 * trae un JWT emitido antes de que la cuenta fuera admin, porque el claim viaja
 * dentro del token y no se refresca solo.
 */
export function translateDbError(error: PostgrestLikeError): DbError {
  switch (error.code) {
    case "42501":
      return new DbError(
        "Sin permisos. Verifica que tu cuenta tenga rol admin y vuelve a iniciar sesión.",
      );
    case "23503":
      return new DbError("No se puede eliminar: hay registros que dependen de este.");
    case "23505":
      return new DbError("Ya existe un registro con ese identificador.");
    case "PGRST202":
      return new DbError("Falta aplicar una migración en la base de datos.");
    default:
      return new DbError(error.message);
  }
}

export async function requireClient() {
  const supabase = await getSupabase();
  if (!supabase) {
    throw new DbError("Sin conexión a la base de datos (revisa las variables de entorno).");
  }
  return supabase;
}
