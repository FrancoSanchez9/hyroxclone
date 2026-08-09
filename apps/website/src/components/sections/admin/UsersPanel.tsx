/**
 * Usuarios registrados, vía la RPC `admin_users()`.
 *
 * No consulta `auth.users` directamente porque no se puede: PostgREST solo
 * expone el esquema `public`. La función corre con permisos elevados, comprueba
 * el rol y devuelve un puñado de columnas — nunca hashes ni tokens.
 */
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw, Search } from "lucide-react";
import { adminUsers, type AdminUser } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { ACCENT } from "@/lib/theme";

const dateFmt = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function UsersPanel() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await adminUsers());
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar los usuarios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div className="flex flex-col items-start gap-4 border border-rl-danger/40 bg-rl-danger/10 p-6">
        <p role="alert" className="flex items-center gap-2 text-sm text-rl-danger">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
        <button
          type="button"
          onClick={() => void load()}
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
        Cargando usuarios…
      </div>
    );
  }

  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? users.filter(
        (u) => u.name.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle),
      )
    : users;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/45"
            aria-hidden="true"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre o correo"
            aria-label="Buscar usuarios"
            className="min-h-11 w-full border border-white/15 bg-white/[0.04] pl-9 pr-3 text-sm text-white outline-none transition-colors duration-150 placeholder:text-rl-text-muted hover:border-white/30 focus:border-rl-accent-ink"
          />
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white active:scale-[0.96]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Actualizar
        </button>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Usuarios registrados, tabla desplazable"
        className="overflow-x-auto border border-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
      >
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">
            Usuarios registrados: nombre, correo, rol, fecha de alta y carreras corridas.
          </caption>
          <thead>
            <tr style={{ background: ACCENT }}>
              {["Nombre", "Correo", "Rol", "Alta", "Carreras"].map((h) => (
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
            {filtered.map((u) => (
              <tr key={u.id} className="transition-colors duration-150 hover:bg-white/[0.03]">
                <td className="px-4 py-3.5 font-semibold text-white">{u.name}</td>
                {/* Sin correo cuando la cuenta se creó con puro teléfono. */}
                <td className="px-4 py-3.5 text-white/70">{u.email || "—"}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={cn(
                      "inline-block px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest",
                      u.role === "admin"
                        ? "bg-rl-accent text-black"
                        : "border border-white/20 text-white/70",
                    )}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-white/60">
                  {dateFmt.format(new Date(u.createdAt))}
                </td>
                <td className="px-4 py-3.5 tabular-nums text-white/70">{u.races}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <p className="border border-t-0 border-white/10 p-8 text-center text-sm text-white/60">
          {needle ? "Ningún usuario coincide con la búsqueda." : "Todavía no hay usuarios."}
        </p>
      )}

      <p className="mt-3 text-xs text-white/60">
        «Carreras» cuenta inscripciones pagadas. Se llenará cuando el checkout cobre de verdad (Fase
        4).
      </p>
    </>
  );
}
