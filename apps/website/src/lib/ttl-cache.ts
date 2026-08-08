/**
 * Caché mínima con vencimiento, compartida por proceso.
 *
 * Existe porque en un mismo render la visibilidad la piden tres sitios distintos:
 * el `beforeLoad` de la ruta, el loader del root (que alimenta Navbar y Footer) y
 * el loader de la página. Sin caché serían tres viajes a Supabase en el camino
 * crítico de cada navegación. Los datos son globales y no dependen del usuario, así
 * que compartirlos entre visitantes del mismo proceso SSR es correcto.
 *
 * El rechazo NUNCA se guarda: si se cachearan los errores, un fallo pasajero de red
 * dejaría el sitio en modo "falla abierto" durante todo el TTL aunque la base ya se
 * hubiera recuperado.
 */

/**
 * TTL corto a propósito: la caché es por proceso, así que este número es cuánto
 * tarda en verse en producción un cambio hecho en el panel. Subirlo ahorraría
 * consultas que ya son baratas a cambio de que el admin crea que el panel no
 * guardó.
 *
 * Vive aquí y no en `site-pages.ts` porque lo comparten páginas y bloques, y
 * ahora `site-pages` lee a `site-sections` para decidir si una página quedó en
 * blanco: dejarlo allá haría circular ese import.
 */
export const VISIBILITY_TTL_MS = 30_000;

interface Entry<T> {
  value: T;
  expiresAt: number;
}

const entries = new Map<string, Entry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

export async function cachedRead<T>(
  key: string,
  ttlMs: number,
  read: () => Promise<T>,
): Promise<T> {
  const hit = entries.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  // Deduplicar la promesa en vuelo: varias rutas pueden pedir la misma clave en el
  // mismo tick antes de que la primera respuesta llegue.
  const running = inFlight.get(key);
  if (running) return running as Promise<T>;

  const promise = read()
    .then((value) => {
      entries.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}

/** Para el panel: tras guardar un cambio, no esperar al TTL para verlo. */
export function invalidateCache(key: string): void {
  entries.delete(key);
}
