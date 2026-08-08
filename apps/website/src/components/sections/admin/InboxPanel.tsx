/**
 * Bandeja de los formularios públicos: contacto, voluntariado y afiliaciones.
 *
 * Sin esta pantalla, la Fase 6 estaría a medias: los mensajes se guardarían en
 * tablas que nadie abre, que es otra forma de perderlos.
 *
 * El estado (nuevo / leído / respondido / archivado) es del admin, no del
 * remitente: sirve para saber qué falta atender sin borrar el histórico.
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Mail, Phone, RefreshCw } from "lucide-react";
import { DbError } from "@/lib/db";
import {
  listInbox,
  setInboxStatus,
  STATUS_LABEL,
  type ApplicationStatus,
  type InboxEntry,
  type InboxKind,
} from "@/lib/forms";
import { cn } from "@/lib/utils";
import { ACCENT_INK } from "@/lib/theme";

const KINDS: { id: InboxKind; label: string }[] = [
  { id: "contacto", label: "Contacto" },
  { id: "voluntario", label: "Voluntarios" },
  { id: "gimnasio", label: "Gimnasios" },
];

const STATUSES: ApplicationStatus[] = ["new", "read", "answered", "archived"];

const dateFmt = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function InboxPanel({ onCountsChanged }: { onCountsChanged?: () => void }) {
  const [kind, setKind] = useState<InboxKind>("contacto");
  const [entries, setEntries] = useState<InboxEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEntries(await listInbox(kind));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la bandeja.");
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeStatus = async (entry: InboxEntry, status: ApplicationStatus) => {
    const previous = entry.status;
    setBusy(entry.id);
    setEntries((list) => list.map((e) => (e.id === entry.id ? { ...e, status } : e)));
    try {
      await setInboxStatus(entry.kind, entry.id, status);
      onCountsChanged?.();
    } catch (e) {
      setEntries((list) => list.map((x) => (x.id === entry.id ? { ...x, status: previous } : x)));
      toast.error(e instanceof DbError ? e.message : "No se pudo cambiar el estado.");
    } finally {
      setBusy(null);
    }
  };

  const visible = showArchived ? entries : entries.filter((e) => e.status !== "archived");
  const archivedCount = entries.length - entries.filter((e) => e.status !== "archived").length;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKind(k.id)}
              className={cn(
                "border px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors duration-150 active:scale-[0.96]",
                kind === k.id
                  ? "border-rl-accent-ink text-rl-accent-ink"
                  : "border-white/15 text-white/50 hover:border-white/40 hover:text-white",
              )}
            >
              {k.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white active:scale-[0.96]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Actualizar
        </button>
      </div>

      {error ? (
        <div className="flex flex-col items-start gap-4 border border-red-500/30 bg-red-500/5 p-6">
          <p className="flex items-center gap-2 text-sm text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </p>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reintentar
          </button>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-3 border border-white/10 p-8 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando…
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {visible.map((entry) => (
              <article
                key={entry.id}
                className={cn(
                  "border bg-white/[0.02] p-5 transition-colors duration-150",
                  entry.status === "new" ? "border-rl-accent-ink/40" : "border-white/10",
                )}
              >
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="flex flex-wrap items-center gap-2 font-semibold text-white">
                      {entry.title}
                      {entry.status === "new" && (
                        <span
                          className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-black"
                          style={{ background: ACCENT_INK }}
                        >
                          Nuevo
                        </span>
                      )}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/50">
                      <a
                        href={`mailto:${entry.email}`}
                        className="inline-flex items-center gap-1.5 transition-colors duration-150 hover:text-white"
                      >
                        <Mail className="h-3 w-3" />
                        {entry.email}
                      </a>
                      {entry.phone && (
                        <a
                          href={`tel:${entry.phone}`}
                          className="inline-flex items-center gap-1.5 transition-colors duration-150 hover:text-white"
                        >
                          <Phone className="h-3 w-3" />
                          {entry.phone}
                        </a>
                      )}
                      <span className="tabular-nums">
                        {dateFmt.format(new Date(entry.createdAt))}
                      </span>
                    </div>
                  </div>

                  <label className="shrink-0">
                    <span className="sr-only">Estado de la solicitud de {entry.title}</span>
                    <select
                      value={entry.status}
                      disabled={busy === entry.id}
                      onChange={(e) =>
                        void changeStatus(entry, e.target.value as ApplicationStatus)
                      }
                      className="min-h-10 border border-white/15 bg-white/[0.04] px-3 text-xs font-bold uppercase tracking-widest text-white/70 outline-none transition-colors duration-150 hover:border-white/40 focus:border-rl-accent-ink disabled:opacity-50"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-rl-surface-canvas">
                          {STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {entry.details.length > 0 && (
                  <dl className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                    {entry.details.map((d) => (
                      <div key={d.label} className="flex gap-1.5">
                        <dt className="font-bold uppercase tracking-widest text-white/35">
                          {d.label}:
                        </dt>
                        <dd className="text-white/70">{d.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {entry.body && (
                  <p className="whitespace-pre-line border-l-2 border-white/10 pl-4 text-sm leading-relaxed text-white/70">
                    {entry.body}
                  </p>
                )}
              </article>
            ))}
          </div>

          {visible.length === 0 && (
            <p className="border border-white/10 p-10 text-center text-sm text-white/40">
              Nada por aquí todavía.
            </p>
          )}

          {archivedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="mt-4 text-xs font-bold uppercase tracking-widest text-white/40 transition-colors duration-150 hover:text-white"
            >
              {showArchived ? "Ocultar archivados" : `Ver ${archivedCount} archivados`}
            </button>
          )}
        </>
      )}
    </>
  );
}
