/**
 * Contenido editable del sitio: gimnasios, atletas, récords y FAQ.
 *
 * Los cuatro son listas con la misma forma — cargar, editar en línea, guardar,
 * borrar — así que comparten `Editable`, una tabla genérica con campos
 * declarados. Escribir cuatro paneles casi idénticos habría sido cuatro veces
 * la misma corrección cada vez que algo cambie.
 *
 * UN SOLO MODELO DE GUARDADO. Antes convivían dos en la misma cuadrícula: las
 * filas existentes se autoguardaban al salir del campo y las nuevas esperaban
 * un botón «Guardar». Con dos reglas simultáneas y ningún indicador, el admin
 * no podía saber si lo que acababa de escribir estaba en la base. Ahora todas
 * las filas se guardan igual — se edita, la fila se marca «Sin guardar», y se
 * pulsa «Guardar» — y cada fila dice en qué estado está.
 *
 * DECISIÓN PENDIENTE DEL CLIENTE: sin breakpoints propios. Falta decidir si el
 * panel es sólo de escritorio; hasta entonces la tabla se desplaza dentro de su
 * contenedor y no desborda el documento. No rediseñar el móvil todavía.
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, Loader2, Plus, RefreshCw } from "lucide-react";
import { DbError } from "@/lib/db";
import {
  deleteAthlete,
  deleteFaqItem,
  deleteGym,
  deleteRecord,
  GYM_LEVEL_LABEL,
  listAthletes,
  listFaqCategories,
  listFaqItems,
  listGyms,
  getRecords,
  saveAthlete,
  saveFaqItem,
  saveGym,
  saveRecord,
  seedFaqFromStatic,
  type Athlete,
  type AthleteRecord,
  type FaqCategoryRow,
  type FaqItem,
  type Gym,
  type GymLevel,
} from "@/lib/content";
import { cn } from "@/lib/utils";
import { ACCENT } from "@/lib/theme";
import { ConfirmDelete } from "./ConfirmDelete";

type SubTab = "gimnasios" | "atletas" | "records" | "faq";

const SUBTABS: { id: SubTab; label: string }[] = [
  { id: "gimnasios", label: "Gimnasios" },
  { id: "atletas", label: "Atletas" },
  { id: "records", label: "Récords" },
  { id: "faq", label: "FAQ" },
];

const input =
  "min-h-11 w-full border border-white/15 bg-white/[0.04] px-2.5 text-sm text-white outline-none transition-colors duration-150 placeholder:text-rl-text-muted hover:border-white/30 focus:border-rl-accent-ink";

/** Los valores de una celda: el resto de tipos no son editables en línea. */
type CellValue = string | number | boolean | null;

const asText = (v: CellValue) => (v === null || v === undefined ? "" : String(v));

/** Un campo editable dentro de la tabla genérica. */
interface Field<T> {
  key: keyof T & string;
  label: string;
  type?: "text" | "number" | "select" | "checkbox" | "textarea";
  options?: { value: string; label: string }[];
  width?: string;
}

/** Cambios pendientes de una fila que ya existe en la base. */
type Pending = Record<string, CellValue>;

function Editable<T extends { id: string }>({
  title,
  caption,
  rows,
  fields,
  loading,
  error,
  onReload,
  onSave,
  onDelete,
  makeEmpty,
  extra,
}: {
  title: string;
  caption: string;
  rows: T[];
  fields: Field<T>[];
  loading: boolean;
  error: string | null;
  onReload: () => void;
  onSave: (row: T) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  makeEmpty: (order: number) => T;
  extra?: React.ReactNode;
}) {
  // Las filas nuevas viven solo en memoria hasta que se guardan: así el admin
  // puede llenar varias columnas antes de escribir nada en la base.
  const [drafts, setDrafts] = useState<T[]>([]);
  // Y las existentes acumulan sus cambios aquí, sin tocar la base hasta que se
  // pulsa «Guardar». Misma regla para las dos.
  const [edits, setEdits] = useState<Record<string, Pending>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  const all = [...rows, ...drafts];
  const isDraft = (id: string) => drafts.some((d) => d.id === id);
  const isDirty = (id: string) => isDraft(id) || Object.keys(edits[id] ?? {}).length > 0;
  const dirtyCount = all.filter((r) => isDirty(r.id)).length;

  const merged = (row: T): T => ({ ...row, ...edits[row.id] }) as T;

  const change = (row: T, key: string, value: CellValue) => {
    setSaved((s) => (s[row.id] ? { ...s, [row.id]: false } : s));
    if (isDraft(row.id)) {
      setDrafts((list) => list.map((d) => (d.id === row.id ? { ...d, [key]: value } : d)));
    } else {
      setEdits((e) => ({ ...e, [row.id]: { ...e[row.id], [key]: value } }));
    }
  };

  const persist = async (row: T) => {
    setBusy(row.id);
    try {
      await onSave(merged(row));
      setDrafts((list) => list.filter((d) => d.id !== row.id));
      setEdits((e) => {
        const next = { ...e };
        delete next[row.id];
        return next;
      });
      setSaved((s) => ({ ...s, [row.id]: true }));
      onReload();
      toast.success("Guardado");
    } catch (e) {
      toast.error(e instanceof DbError ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (row: T) => {
    if (isDraft(row.id)) {
      setDrafts((list) => list.filter((d) => d.id !== row.id));
      return;
    }
    setBusy(row.id);
    try {
      await onDelete(row.id);
      onReload();
      toast.success("Eliminado");
    } catch (e) {
      toast.error(e instanceof DbError ? e.message : "No se pudo eliminar.");
    } finally {
      setBusy(null);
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
          onClick={onReload}
          className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 hover:border-white/50 hover:text-white"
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
        Cargando {title.toLowerCase()}…
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/60">
          {rows.length} en la base
          {dirtyCount > 0 && <span className="text-rl-warning"> · {dirtyCount} sin guardar</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {extra}
          <button
            type="button"
            onClick={onReload}
            className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 hover:border-white/50 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => setDrafts((list) => [...list, makeEmpty(all.length + 1)])}
            className="inline-flex min-h-11 items-center gap-2 border border-rl-accent-ink bg-rl-accent px-4 text-xs font-bold uppercase tracking-widest text-black"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Agregar
          </button>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label={`${title}, tabla desplazable`}
        className="overflow-x-auto border border-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
      >
        <table className="w-full text-left text-sm" style={{ minWidth: 40 * fields.length + 320 }}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr style={{ background: ACCENT }}>
              {fields.map((f) => (
                <th
                  key={f.key}
                  scope="col"
                  className="px-3 py-3 text-[11px] font-bold uppercase tracking-widest text-black"
                  style={{ width: f.width }}
                >
                  {f.label}
                </th>
              ))}
              <th
                scope="col"
                className="px-3 py-3 text-right text-[11px] font-bold uppercase tracking-widest text-black"
              >
                Estado y acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {all.map((row) => {
              const draft = isDraft(row.id);
              const dirty = isDirty(row.id);
              const rowBusy = busy === row.id;
              const view = merged(row);
              // Sólo se etiqueta la fila si la primera columna es texto. Un
              // `String(objeto)` daría "[object Object]" en la confirmación de
              // borrado, que es peor que caer al genérico "esta fila".
              const firstValue = (view as Record<string, unknown>)[fields[0].key];
              const name = typeof firstValue === "string" ? firstValue.trim() : "";
              const rowLabel = name || (draft ? "la fila nueva" : "esta fila");

              return (
                <tr key={row.id} className={cn("align-top", dirty && "bg-rl-accent-ink/5")}>
                  {fields.map((f) => {
                    const value = view[f.key] as CellValue;

                    return (
                      <td key={f.key} className="px-2 py-2">
                        {f.type === "checkbox" ? (
                          <input
                            type="checkbox"
                            checked={Boolean(value)}
                            aria-label={f.label}
                            className="mt-3 h-4 w-4 accent-rl-accent-ink"
                            onChange={(e) => change(row, f.key, e.target.checked)}
                          />
                        ) : f.type === "select" ? (
                          <select
                            className={input}
                            value={asText(value)}
                            aria-label={f.label}
                            onChange={(e) => change(row, f.key, e.target.value)}
                          >
                            {f.options?.map((o) => (
                              <option
                                key={o.value}
                                value={o.value}
                                className="bg-rl-surface-canvas"
                              >
                                {o.label}
                              </option>
                            ))}
                          </select>
                        ) : f.type === "textarea" ? (
                          <textarea
                            className={cn(input, "min-h-20 py-2")}
                            value={asText(value)}
                            aria-label={f.label}
                            onChange={(e) => change(row, f.key, e.target.value)}
                          />
                        ) : (
                          <input
                            type={f.type === "number" ? "number" : "text"}
                            className={input}
                            value={asText(value)}
                            aria-label={f.label}
                            onChange={(e) =>
                              change(
                                row,
                                f.key,
                                f.type === "number"
                                  ? e.target.value === ""
                                    ? null
                                    : Number(e.target.value)
                                  : e.target.value,
                              )
                            }
                          />
                        )}
                      </td>
                    );
                  })}
                  <td className="whitespace-nowrap px-2 py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Estado explícito por fila: sin esto el admin no sabe si
                          lo que escribió llegó a la base. */}
                      <span
                        aria-live="polite"
                        className={cn(
                          "text-xs font-bold uppercase tracking-widest",
                          rowBusy
                            ? "text-white/60"
                            : dirty
                              ? "text-rl-warning"
                              : saved[row.id]
                                ? "text-rl-success"
                                : "text-white/60",
                        )}
                      >
                        {rowBusy ? (
                          "Guardando…"
                        ) : dirty ? (
                          "Sin guardar"
                        ) : saved[row.id] ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Guardado
                          </span>
                        ) : (
                          "En la base"
                        )}
                      </span>

                      {dirty && (
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() => void persist(row)}
                          className="min-h-11 border border-rl-accent-ink bg-rl-accent px-3 text-xs font-bold uppercase tracking-widest text-black disabled:opacity-40"
                        >
                          {rowBusy ? "…" : "Guardar"}
                        </button>
                      )}

                      <ConfirmDelete
                        label={draft ? `Descartar ${rowLabel}` : `Eliminar ${rowLabel}`}
                        question={draft ? "¿Descartar la fila?" : `¿Eliminar ${rowLabel}?`}
                        busy={rowBusy}
                        onConfirm={() => void remove(row)}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {all.length === 0 && (
        <p className="border border-t-0 border-white/10 p-8 text-center text-sm text-white/60">
          Nada todavía. Usa «Agregar» para crear el primero.
        </p>
      )}

      <p className="mt-3 text-xs text-white/60">
        Nada se escribe en la base hasta que pulsas «Guardar» en la fila. Las filas con cambios
        pendientes quedan marcadas «Sin guardar».
      </p>
    </>
  );
}

const tempId = (n: number) => `nuevo-${n}-${String(n * 7919)}`;

export function ContentPanel() {
  const [tab, setTab] = useState<SubTab>("gimnasios");

  const [gyms, setGyms] = useState<Gym[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [records, setRecords] = useState<AthleteRecord[]>([]);
  const [faqItems, setFaqItems] = useState<FaqItem[]>([]);
  const [faqCats, setFaqCats] = useState<FaqCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [g, a, r, fc, fi] = await Promise.all([
        listGyms(),
        listAthletes(),
        getRecords(),
        listFaqCategories(),
        listFaqItems(),
      ]);
      setGyms(g);
      setAthletes(a);
      setRecords(r);
      setFaqCats(fc);
      setFaqItems(fi);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar el contenido.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const importFaq = async () => {
    try {
      const n = await seedFaqFromStatic();
      toast.success(
        n > 0 ? `${n} preguntas importadas` : "El FAQ ya tiene contenido; no se importó nada.",
      );
      await load();
    } catch (e) {
      toast.error(e instanceof DbError ? e.message : "No se pudo importar el FAQ.");
    }
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {SUBTABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={cn(
              "min-h-11 border px-4 text-xs font-bold uppercase tracking-widest transition-colors duration-150 active:scale-[0.96]",
              tab === t.id
                ? "border-rl-accent-ink text-rl-accent-ink"
                : "border-white/15 text-white/60 hover:border-white/40 hover:text-white",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "gimnasios" && (
        <Editable<Gym>
          title="Gimnasios"
          caption="Gimnasios publicados en el sitio, editables campo por campo."
          rows={gyms}
          loading={loading}
          error={error}
          onReload={() => void load()}
          onSave={saveGym}
          onDelete={deleteGym}
          makeEmpty={(order) => ({
            id: tempId(order),
            name: "",
            city: "",
            state: null,
            address: null,
            level: "running_club" as GymLevel,
            mapsUrl: null,
            imageUrl: null,
            website: null,
            instagram: null,
            contactEmail: null,
            phone: null,
            active: true,
            sortOrder: order,
          })}
          fields={[
            { key: "name", label: "Nombre" },
            { key: "city", label: "Ciudad", width: "9rem" },
            { key: "address", label: "Dirección" },
            {
              key: "level",
              label: "Nivel",
              type: "select",
              width: "12rem",
              options: (Object.keys(GYM_LEVEL_LABEL) as GymLevel[]).map((l) => ({
                value: l,
                label: GYM_LEVEL_LABEL[l],
              })),
            },
            { key: "instagram", label: "Instagram", width: "9rem" },
            { key: "sortOrder", label: "Orden", type: "number", width: "5rem" },
            { key: "active", label: "Visible", type: "checkbox", width: "4rem" },
          ]}
        />
      )}

      {tab === "atletas" && (
        <Editable<Athlete>
          title="Atletas"
          caption="Atletas destacados del sitio, editables campo por campo."
          rows={athletes}
          loading={loading}
          error={error}
          onReload={() => void load()}
          onSave={saveAthlete}
          onDelete={deleteAthlete}
          makeEmpty={(order) => ({
            id: tempId(order),
            name: "",
            country: null,
            flagCode: null,
            division: null,
            bestMark: null,
            rank: null,
            imageUrl: null,
            bio: null,
            instagram: null,
            active: true,
            sortOrder: order,
          })}
          fields={[
            { key: "name", label: "Nombre" },
            { key: "division", label: "División", width: "10rem" },
            { key: "bestMark", label: "Mejor marca", width: "8rem" },
            { key: "rank", label: "Rank", type: "number", width: "5rem" },
            { key: "country", label: "País", width: "8rem" },
            { key: "flagCode", label: "Bandera", width: "6rem" },
            { key: "imageUrl", label: "Imagen (URL)" },
            { key: "sortOrder", label: "Orden", type: "number", width: "5rem" },
            { key: "active", label: "Visible", type: "checkbox", width: "4rem" },
          ]}
        />
      )}

      {tab === "records" && (
        <Editable<AthleteRecord>
          title="Récords"
          caption="Récords por división, editables campo por campo."
          rows={records}
          loading={loading}
          error={error}
          onReload={() => void load()}
          onSave={saveRecord}
          onDelete={deleteRecord}
          makeEmpty={(order) => ({
            id: tempId(order),
            division: "",
            athleteName: "",
            mark: "",
            year: null,
            sortOrder: order,
          })}
          fields={[
            { key: "division", label: "División" },
            { key: "athleteName", label: "Atleta" },
            { key: "mark", label: "Marca", width: "8rem" },
            { key: "year", label: "Año", width: "6rem" },
            { key: "sortOrder", label: "Orden", type: "number", width: "5rem" },
          ]}
        />
      )}

      {tab === "faq" && (
        <Editable<FaqItem>
          title="Preguntas"
          caption="Preguntas frecuentes publicadas, editables campo por campo."
          rows={faqItems}
          loading={loading}
          error={error}
          onReload={() => void load()}
          onSave={saveFaqItem}
          onDelete={deleteFaqItem}
          makeEmpty={(order) => ({
            id: tempId(order),
            categoryId: faqCats[0]?.id ?? "",
            question: "",
            answer: "",
            sortOrder: order,
            active: true,
          })}
          extra={
            faqCats.length === 0 ? (
              <button
                type="button"
                onClick={() => void importFaq()}
                className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 hover:border-white/50 hover:text-white"
              >
                Importar las 58 preguntas actuales
              </button>
            ) : undefined
          }
          fields={[
            {
              key: "categoryId",
              label: "Categoría",
              type: "select",
              width: "14rem",
              options: faqCats.map((c) => ({ value: c.id, label: c.title })),
            },
            { key: "question", label: "Pregunta" },
            { key: "answer", label: "Respuesta", type: "textarea" },
            { key: "sortOrder", label: "Orden", type: "number", width: "5rem" },
            { key: "active", label: "Visible", type: "checkbox", width: "4rem" },
          ]}
        />
      )}

      {tab === "faq" && faqCats.length === 0 && !loading && (
        <p className="mt-4 border border-rl-warning/40 bg-rl-warning/10 p-4 text-sm text-rl-warning">
          El FAQ todavía no está en la base: el sitio está mostrando las 58 preguntas del respaldo
          en código. Impórtalas para poder editarlas desde aquí.
        </p>
      )}
    </>
  );
}
