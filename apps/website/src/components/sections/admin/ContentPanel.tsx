/**
 * Contenido editable del sitio: gimnasios, atletas, récords y FAQ.
 *
 * Los cuatro son listas con la misma forma — cargar, editar en línea, guardar,
 * borrar — así que comparten `Editable`, una tabla genérica con campos
 * declarados. Escribir cuatro paneles casi idénticos habría sido cuatro veces
 * la misma corrección cada vez que algo cambie.
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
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
import { ACCENT, ACCENT_INK } from "@/lib/theme";

type SubTab = "gimnasios" | "atletas" | "records" | "faq";

const SUBTABS: { id: SubTab; label: string }[] = [
  { id: "gimnasios", label: "Gimnasios" },
  { id: "atletas", label: "Atletas" },
  { id: "records", label: "Récords" },
  { id: "faq", label: "FAQ" },
];

const input =
  "min-h-10 w-full border border-white/15 bg-white/[0.04] px-2.5 text-sm text-white outline-none transition-colors duration-150 hover:border-white/30 focus:border-rl-accent-ink";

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

function Editable<T extends { id: string }>({
  title,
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
  const [draft, setDraft] = useState<T[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const all = [...rows, ...draft];

  // Solo toca el borrador. Una fila que ya existe no se muta aquí: se persiste
  // y la recarga trae el valor confirmado por la base.
  const updateDraft = (id: string, key: string, value: CellValue) =>
    setDraft((list) => list.map((d) => (d.id === id ? { ...d, [key]: value } : d)));

  const persist = async (row: T) => {
    setBusy(row.id);
    try {
      await onSave(row);
      setDraft((list) => list.filter((d) => d.id !== row.id));
      onReload();
      toast.success("Guardado");
    } catch (e) {
      toast.error(e instanceof DbError ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (row: T) => {
    if (draft.some((d) => d.id === row.id)) {
      setDraft((list) => list.filter((d) => d.id !== row.id));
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
      <div className="flex flex-col items-start gap-4 border border-red-500/30 bg-red-500/5 p-6">
        <p className="flex items-center gap-2 text-sm text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </p>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/60 hover:border-white/50 hover:text-white"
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
        Cargando {title.toLowerCase()}…
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/50">
          {rows.length} en la base
          {draft.length > 0 && ` · ${draft.length} sin guardar`}
        </p>
        <div className="flex flex-wrap gap-2">
          {extra}
          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/60 hover:border-white/50 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => setDraft((list) => [...list, makeEmpty(all.length + 1)])}
            className="inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-black"
            style={{ background: ACCENT_INK, borderColor: ACCENT_INK }}
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-white/10">
        <table className="w-full text-left text-sm" style={{ minWidth: 40 * fields.length + 200 }}>
          <thead>
            <tr style={{ background: ACCENT }}>
              {fields.map((f) => (
                <th
                  key={f.key}
                  className="px-3 py-3 text-[10px] font-bold uppercase tracking-widest text-black"
                  style={{ width: f.width }}
                >
                  {f.label}
                </th>
              ))}
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {all.map((row) => {
              const isNew = draft.some((d) => d.id === row.id);
              return (
                <tr key={row.id} className={cn("align-top", isNew && "bg-rl-accent-ink/5")}>
                  {fields.map((f) => {
                    const value = row[f.key] as CellValue;
                    const commit = (v: CellValue) => {
                      if (isNew) updateDraft(row.id, f.key, v);
                      else if (v !== value) void persist({ ...row, [f.key]: v });
                    };

                    return (
                      <td key={f.key} className="px-2 py-2">
                        {f.type === "checkbox" ? (
                          <input
                            type="checkbox"
                            checked={Boolean(value)}
                            aria-label={f.label}
                            className="h-4 w-4 accent-rl-accent-ink"
                            onChange={(e) => commit(e.target.checked)}
                          />
                        ) : f.type === "select" ? (
                          <select
                            className={input}
                            value={asText(value)}
                            aria-label={f.label}
                            onChange={(e) => commit(e.target.value)}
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
                            defaultValue={asText(value)}
                            aria-label={f.label}
                            onBlur={(e) => commit(e.target.value)}
                          />
                        ) : (
                          <input
                            type={f.type === "number" ? "number" : "text"}
                            className={input}
                            defaultValue={asText(value)}
                            aria-label={f.label}
                            onBlur={(e) =>
                              commit(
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
                    {isNew && (
                      <button
                        type="button"
                        disabled={busy === row.id}
                        onClick={() => void persist(row)}
                        className="mr-1.5 border px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-black disabled:opacity-40"
                        style={{ background: ACCENT_INK, borderColor: ACCENT_INK }}
                      >
                        {busy === row.id ? "…" : "Guardar"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy === row.id}
                      onClick={() => void remove(row)}
                      aria-label="Eliminar"
                      className="border border-white/15 p-2 text-white/40 transition-colors duration-150 hover:border-red-500/60 hover:text-red-400 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {all.length === 0 && (
        <p className="border border-t-0 border-white/10 p-8 text-center text-sm text-white/40">
          Nada todavía. Usa «Agregar» para crear el primero.
        </p>
      )}

      <p className="mt-3 text-xs text-white/35">
        Los cambios en filas existentes se guardan al salir del campo.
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
            className={cn(
              "border px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors duration-150 active:scale-[0.96]",
              tab === t.id
                ? "border-rl-accent-ink text-rl-accent-ink"
                : "border-white/15 text-white/50 hover:border-white/40 hover:text-white",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "gimnasios" && (
        <Editable<Gym>
          title="Gimnasios"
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
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/70 hover:border-white/50 hover:text-white"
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
        <p className="mt-4 border border-amber-400/30 bg-amber-400/5 p-4 text-sm text-amber-200/80">
          El FAQ todavía no está en la base: el sitio está mostrando las 58 preguntas del respaldo
          en código. Impórtalas para poder editarlas desde aquí.
        </p>
      )}
    </>
  );
}
