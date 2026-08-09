/**
 * Alta y edición de eventos para /admin.
 *
 * Escribe directo a Supabase con la sesión del admin: el RLS de `events` es la
 * autorización real, así que no hace falta un backend intermedio. Si un usuario
 * sin rol abriera este formulario, guardar fallaría con 42501 — no es una
 * pantalla protegida por cortesía.
 *
 * Tres decisiones de forma, todas por el mismo motivo (es un formulario de
 * veinte campos dentro de un modal):
 *
 * 1. La validación devuelve **todos** los errores y los pinta junto a su campo.
 *    Un toast que se desvanece obliga a recordar el mensaje mientras se busca
 *    cuál de los veinte campos lo provocó.
 * 2. Los campos van en `<fieldset>` con `<legend>`: identidad, ubicación,
 *    fechas y cupo, imagen, categorías, precios, textos, horarios y estado. Un
 *    lector de pantalla anuncia el grupo al entrar en cada campo, y la vista
 *    deja de ser un muro.
 * 3. Cerrar con cambios sin guardar pregunta antes. Perder veinte campos por un
 *    Escape era una posibilidad real.
 */
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import type { PriceTier, RunluvEvent } from "@/data/events";
import { divisions } from "@/data/events";
import { saveEvent, uploadEventImage, type EventKind } from "@/lib/events";
import { DbError } from "@/lib/db";
import { cn } from "@/lib/utils";
import { AdminDialog } from "./AdminDialog";

const label = "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-white/60";
const input =
  "min-h-11 w-full border border-white/15 bg-white/[0.04] px-3 text-sm text-white outline-none transition-colors duration-150 placeholder:text-rl-text-muted hover:border-white/30 focus:border-rl-accent-ink aria-[invalid=true]:border-rl-danger";
const area = `${input} min-h-28 py-2.5 leading-relaxed`;
const legend = "mb-3 text-xs font-bold uppercase tracking-[0.22em] text-rl-accent-ink";
const fieldset = "border-0 p-0";
const hint = "mt-1 text-xs text-white/60";

/** El id es el slug de /eventos/<id> y la FK de `orders`: minúsculas, sin acentos. */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Estado editable: todo string, porque eso es lo que devuelve un <input>. */
interface Draft {
  id: string;
  name: string;
  city: string;
  venue: string;
  address: string;
  date: string;
  endDate: string;
  country: string;
  categories: string[];
  prices: PriceTier[];
  currency: string;
  imageUrl: string;
  tagline: string;
  about: string;
  description: string;
  /**
   * Los bloques del día se guardan como el texto crudo que el admin escribe y
   * se interpretan al enviar. Antes el textarea era `defaultValue` + `onBlur`:
   * escribir un bloque y enviar con Enter sin salir del campo tiraba el dato
   * sin decir nada.
   */
  schedule: { day: string; waves: string }[];
  spotsLeft: string;
  soldOut: boolean;
  mapsUrl: string;
}

/** Convierte "07:00 | Salida bloque A" en { time, label }, una línea por bloque. */
function parseWaves(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [time, ...rest] = line.split("|");
      return { time: time.trim(), label: rest.join("|").trim() };
    });
}

function wavesToText(waves: { time: string; label: string }[]) {
  return waves.map((w) => `${w.time} | ${w.label}`).join("\n");
}

function toDraft(event: RunluvEvent | null): Draft {
  return {
    id: event?.id ?? "",
    name: event?.name ?? "",
    city: event?.city ?? "",
    venue: event?.venue ?? "",
    address: event?.address ?? "",
    date: event?.date ?? "",
    endDate: event?.endDate ?? "",
    country: event?.country ?? "México",
    categories: event?.categories ?? [],
    prices: event?.prices ?? [{ label: "Early Bird", price: 0, available: true }],
    currency: event?.currency ?? "MXN",
    imageUrl: event?.imageUrl ?? "",
    tagline: event?.tagline ?? "",
    about: event?.about ?? "",
    description: (event?.description ?? []).join("\n\n"),
    schedule: (event?.schedule ?? []).map((d) => ({ day: d.day, waves: wavesToText(d.waves) })),
    spotsLeft: event?.spotsLeft === undefined ? "" : String(event.spotsLeft),
    soldOut: event?.soldOut ?? false,
    mapsUrl: event?.mapsUrl ?? "",
  };
}

function toEvent(draft: Draft): RunluvEvent {
  const paragraphs = draft.description
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const schedule = draft.schedule
    .map((d) => ({ day: d.day.trim(), waves: parseWaves(d.waves) }))
    .filter((d) => d.day || d.waves.length > 0);

  return {
    id: draft.id.trim(),
    name: draft.name.trim(),
    city: draft.city.trim(),
    venue: draft.venue.trim(),
    address: draft.address.trim() || undefined,
    date: draft.date,
    endDate: draft.endDate || undefined,
    country: draft.country.trim() || "México",
    categories: draft.categories,
    registrationUrl: `/eventos/${draft.id.trim()}`,
    imageUrl: draft.imageUrl.trim() || undefined,
    soldOut: draft.soldOut,
    about: draft.about.trim() || undefined,
    tagline: draft.tagline.trim() || undefined,
    description: paragraphs.length ? paragraphs : undefined,
    // Vacío = sin control de cupo. Cero = agotado. No es lo mismo, y la columna
    // acepta null justo para poder distinguirlos.
    spotsLeft: draft.spotsLeft === "" ? undefined : Number(draft.spotsLeft),
    currency: draft.currency.trim() || "MXN",
    prices: draft.prices.filter((p) => p.label.trim()),
    schedule: schedule.length ? schedule : undefined,
    mapsUrl: draft.mapsUrl.trim() || undefined,
  };
}

/** Las claves son los `id` del DOM: así el foco va al primer campo con error. */
type Errors = Partial<Record<string, string>>;

/** Orden de lectura del formulario, que es el orden en que se corrigen. */
const FIELD_ORDER = [
  "ev-name",
  "ev-id",
  "ev-city",
  "ev-venue",
  "ev-date",
  "ev-enddate",
  "ev-spots",
  "ev-prices",
];

function validate(draft: Draft): Errors {
  const errors: Errors = {};

  if (!draft.name.trim()) errors["ev-name"] = "Falta el nombre del evento.";

  if (!draft.id.trim()) errors["ev-id"] = "Falta el identificador (slug).";
  else if (!SLUG.test(draft.id.trim())) {
    errors["ev-id"] = "Sólo minúsculas, números y guiones (ej. puebla-2027).";
  }

  if (!draft.city.trim()) errors["ev-city"] = "Falta la ciudad.";
  if (!draft.venue.trim()) errors["ev-venue"] = "Falta la sede.";
  if (!draft.date) errors["ev-date"] = "Falta la fecha.";

  if (draft.endDate && draft.endDate < draft.date) {
    errors["ev-enddate"] = "La fecha de cierre es anterior a la de inicio.";
  }
  if (draft.spotsLeft !== "" && Number(draft.spotsLeft) < 0) {
    errors["ev-spots"] = "El cupo no puede ser negativo.";
  }
  if (draft.prices.some((p) => p.label.trim() && p.price < 0)) {
    errors["ev-prices"] = "Hay un precio negativo.";
  }

  return errors;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={`${id}-error`}
      role="alert"
      className="mt-1 flex items-start gap-1.5 text-xs text-rl-danger"
    >
      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

const KNOWN_CATEGORIES = [...divisions.map((d) => d.name), "Teams", "LUV Pro"];

export function EventForm({
  event,
  kind,
  onSaved,
  onCancel,
}: {
  event: RunluvEvent | null;
  kind: EventKind;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const isEdit = event !== null;
  const [draft, setDraft] = useState<Draft>(() => toDraft(event));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const initial = useRef(JSON.stringify(toDraft(event)));

  const dirty = JSON.stringify(draft) !== initial.current;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  /** Petición de cierre: con cambios pendientes pregunta antes de tirarlos. */
  const requestClose = () => {
    if (dirty) setConfirmClose(true);
    else onCancel();
  };

  const describedBy = (id: string, extra?: string) =>
    [errors[id] ? `${id}-error` : null, extra].filter(Boolean).join(" ") || undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(draft);
    setErrors(found);

    if (Object.keys(found).length > 0) {
      const firstId = FIELD_ORDER.find((id) => found[id]) ?? Object.keys(found)[0];
      document.getElementById(firstId)?.focus();
      return;
    }

    setSaving(true);
    try {
      await saveEvent(toEvent(draft), kind);
      toast.success(isEdit ? "Evento actualizado" : "Evento creado");
      onSaved();
    } catch (error) {
      toast.error(error instanceof DbError ? error.message : "No se pudo guardar el evento.");
    } finally {
      setSaving(false);
    }
  };

  const handleImage = async (file: File | undefined) => {
    if (!file) return;
    // La imagen se sube al bucket antes de guardar el evento: si el admin
    // cancela, queda un archivo huérfano — barato — pero nunca una fila
    // apuntando a una URL que no existe.
    setUploading(true);
    try {
      const url = await uploadEventImage(draft.id || slugify(draft.name), file);
      set("imageUrl", url);
      toast.success("Imagen subida");
    } catch (error) {
      toast.error(error instanceof DbError ? error.message : "No se pudo subir la imagen.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const toggleCategory = (name: string) =>
    set(
      "categories",
      draft.categories.includes(name)
        ? draft.categories.filter((c) => c !== name)
        : [...draft.categories, name],
    );

  const errorCount = Object.keys(errors).length;

  return (
    <AdminDialog labelledBy="event-form-title" onRequestClose={requestClose}>
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-3xl border border-white/15 bg-rl-surface-canvas p-6 sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2
            id="event-form-title"
            className="text-2xl uppercase leading-none text-white sm:text-3xl"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            {isEdit ? `Editar ${event.name}` : "Nuevo evento"}
          </h2>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Cerrar el formulario del evento"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center border border-white/15 text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {confirmClose && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center gap-3 border border-rl-warning bg-rl-warning/10 p-4"
          >
            <p className="mr-auto text-sm text-rl-warning">
              Hay cambios sin guardar en este evento. Si cierras ahora se pierden.
            </p>
            <button
              type="button"
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              onClick={() => setConfirmClose(false)}
              className="min-h-11 border border-white/25 px-4 text-xs font-bold uppercase tracking-widest text-white transition-colors duration-150 hover:border-white/60"
            >
              Seguir editando
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-11 border border-rl-danger px-4 text-xs font-bold uppercase tracking-widest text-rl-danger transition-colors duration-150 hover:bg-rl-danger/10"
            >
              Descartar cambios
            </button>
          </div>
        )}

        {errorCount > 0 && (
          <p
            role="alert"
            className="mb-6 flex items-start gap-2 border border-rl-danger/40 bg-rl-danger/10 p-4 text-sm text-rl-danger"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {errorCount === 1
              ? "Falta corregir un campo, marcado abajo."
              : `Faltan corregir ${errorCount} campos, marcados abajo.`}
          </p>
        )}

        <div className="flex flex-col gap-8">
          {/* ── Identidad ─────────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Identidad</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="ev-name">
                  Nombre *
                </label>
                <input
                  id="ev-name"
                  className={input}
                  value={draft.name}
                  aria-invalid={Boolean(errors["ev-name"])}
                  aria-describedby={describedBy("ev-name")}
                  onChange={(e) => {
                    const name = e.target.value;
                    setDraft((d) => ({
                      ...d,
                      name,
                      // El slug se autocompleta solo al crear: al editar es la URL
                      // pública y la FK de las órdenes, así que no se toca.
                      id: isEdit || d.id !== slugify(d.name) ? d.id : slugify(name),
                    }));
                  }}
                  placeholder="runluv® Puebla"
                />
                <FieldError id="ev-name" message={errors["ev-name"]} />
              </div>
              <div>
                <label className={label} htmlFor="ev-id">
                  Identificador (URL) *
                </label>
                <input
                  id="ev-id"
                  className={cn(input, isEdit && "cursor-not-allowed opacity-50")}
                  value={draft.id}
                  readOnly={isEdit}
                  aria-invalid={Boolean(errors["ev-id"])}
                  aria-describedby={describedBy("ev-id", "ev-id-hint")}
                  onChange={(e) => set("id", e.target.value)}
                  placeholder="puebla-2027"
                />
                <FieldError id="ev-id" message={errors["ev-id"]} />
                <p id="ev-id-hint" className={hint}>
                  {isEdit
                    ? "No se puede cambiar: es la URL pública y liga las inscripciones."
                    : `Quedará en /eventos/${draft.id || "…"}`}
                </p>
              </div>
            </div>
          </fieldset>

          {/* ── Ubicación ─────────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Ubicación</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={label} htmlFor="ev-city">
                  Ciudad *
                </label>
                <input
                  id="ev-city"
                  className={input}
                  value={draft.city}
                  aria-invalid={Boolean(errors["ev-city"])}
                  aria-describedby={describedBy("ev-city")}
                  onChange={(e) => set("city", e.target.value)}
                />
                <FieldError id="ev-city" message={errors["ev-city"]} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="ev-venue">
                  Sede *
                </label>
                <input
                  id="ev-venue"
                  className={input}
                  value={draft.venue}
                  aria-invalid={Boolean(errors["ev-venue"])}
                  aria-describedby={describedBy("ev-venue")}
                  onChange={(e) => set("venue", e.target.value)}
                  placeholder="Autódromo…"
                />
                <FieldError id="ev-venue" message={errors["ev-venue"]} />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className={label} htmlFor="ev-country">
                  País
                </label>
                <input
                  id="ev-country"
                  className={input}
                  value={draft.country}
                  onChange={(e) => set("country", e.target.value)}
                />
              </div>
              <div>
                <label className={label} htmlFor="ev-address">
                  Dirección
                </label>
                <input
                  id="ev-address"
                  className={input}
                  value={draft.address}
                  onChange={(e) => set("address", e.target.value)}
                />
              </div>
              <div>
                <label className={label} htmlFor="ev-maps">
                  Link de Google Maps
                </label>
                <input
                  id="ev-maps"
                  className={input}
                  value={draft.mapsUrl}
                  onChange={(e) => set("mapsUrl", e.target.value)}
                  placeholder="https://maps.google.com/?q=…"
                />
              </div>
            </div>
          </fieldset>

          {/* ── Fechas y cupo ─────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Fechas y cupo</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={label} htmlFor="ev-date">
                  Fecha *
                </label>
                <input
                  id="ev-date"
                  type="date"
                  className={input}
                  value={draft.date}
                  aria-invalid={Boolean(errors["ev-date"])}
                  aria-describedby={describedBy("ev-date")}
                  onChange={(e) => set("date", e.target.value)}
                />
                <FieldError id="ev-date" message={errors["ev-date"]} />
              </div>
              <div>
                <label className={label} htmlFor="ev-enddate">
                  Fecha de cierre
                </label>
                <input
                  id="ev-enddate"
                  type="date"
                  className={input}
                  value={draft.endDate}
                  aria-invalid={Boolean(errors["ev-enddate"])}
                  aria-describedby={describedBy("ev-enddate")}
                  onChange={(e) => set("endDate", e.target.value)}
                />
                <FieldError id="ev-enddate" message={errors["ev-enddate"]} />
              </div>
              <div>
                <label className={label} htmlFor="ev-spots">
                  Cupo restante
                </label>
                <input
                  id="ev-spots"
                  type="number"
                  min={0}
                  className={input}
                  value={draft.spotsLeft}
                  aria-invalid={Boolean(errors["ev-spots"])}
                  aria-describedby={describedBy("ev-spots", "ev-spots-hint")}
                  onChange={(e) => set("spotsLeft", e.target.value)}
                  placeholder="Sin límite"
                />
                <FieldError id="ev-spots" message={errors["ev-spots"]} />
                <p id="ev-spots-hint" className={hint}>
                  Vacío = sin control de cupo. Cero = agotado.
                </p>
              </div>
            </div>
          </fieldset>

          {/* ── Imagen ────────────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Imagen</legend>
            <div className="flex flex-wrap items-start gap-4 border border-white/10 bg-white/[0.02] p-4">
              {draft.imageUrl ? (
                <img
                  src={draft.imageUrl}
                  alt="Vista previa"
                  className="h-24 w-40 shrink-0 border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-24 w-40 shrink-0 items-center justify-center border border-dashed border-white/15 text-xs text-white/60">
                  Sin imagen
                </div>
              )}
              <div className="flex min-w-52 flex-1 flex-col gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/webp,image/jpeg,image/png,image/avif"
                  className="hidden"
                  onChange={(e) => void handleImage(e.target.files?.[0])}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-3 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white disabled:opacity-40"
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {uploading ? "Subiendo…" : "Subir imagen"}
                  </button>
                  {draft.imageUrl && (
                    <button
                      type="button"
                      onClick={() => set("imageUrl", "")}
                      className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-3 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <input
                  className={input}
                  value={draft.imageUrl}
                  onChange={(e) => set("imageUrl", e.target.value)}
                  placeholder="…o pega una URL"
                  aria-label="URL de la imagen"
                  aria-describedby="ev-image-hint"
                />
                <p id="ev-image-hint" className="text-xs text-white/60">
                  WebP, JPG, PNG o AVIF. Máximo 5 MB. Se recomienda 1200×700.
                </p>
              </div>
            </div>
          </fieldset>

          {/* ── Categorías ────────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Categorías</legend>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...KNOWN_CATEGORIES, ...draft.categories])].map((name) => {
                const on = draft.categories.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleCategory(name)}
                    className={cn(
                      "min-h-11 border px-3 text-xs font-bold uppercase tracking-widest transition-colors duration-150 active:scale-[0.96]",
                      on
                        ? "border-rl-accent-ink bg-rl-accent text-black"
                        : "border-white/15 text-white/60 hover:border-white/40 hover:text-white",
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* ── Precios ───────────────────────────────────────────────── */}
          <fieldset className={fieldset} id="ev-prices" tabIndex={-1}>
            <legend className={legend}>Precios</legend>
            <p className="mb-2 text-xs text-white/60">
              El sitio cobra el primer tramo marcado como disponible.
            </p>
            <FieldError id="ev-prices" message={errors["ev-prices"]} />
            <div className="mt-2 flex flex-col gap-2">
              {draft.prices.map((tier, i) => (
                <div
                  key={i}
                  className="grid items-center gap-2 border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-[1.2fr_0.8fr_1.4fr_auto_auto]"
                >
                  <input
                    className={input}
                    value={tier.label}
                    aria-label={`Nombre del tramo ${i + 1}`}
                    placeholder="Early Bird"
                    onChange={(e) => {
                      const next = [...draft.prices];
                      next[i] = { ...tier, label: e.target.value };
                      set("prices", next);
                    }}
                  />
                  <input
                    className={input}
                    type="number"
                    min={0}
                    value={tier.price}
                    aria-label={`Precio del tramo ${i + 1}`}
                    onChange={(e) => {
                      const next = [...draft.prices];
                      next[i] = { ...tier, price: Number(e.target.value) };
                      set("prices", next);
                    }}
                  />
                  <input
                    className={input}
                    value={tier.note ?? ""}
                    aria-label={`Nota del tramo ${i + 1}`}
                    placeholder="Nota (opcional)"
                    onChange={(e) => {
                      const next = [...draft.prices];
                      next[i] = { ...tier, note: e.target.value || undefined };
                      set("prices", next);
                    }}
                  />
                  <label className="flex min-h-11 items-center gap-2 whitespace-nowrap px-1 text-xs font-bold uppercase tracking-widest text-white/60">
                    <input
                      type="checkbox"
                      checked={tier.available}
                      className="h-4 w-4 accent-rl-accent-ink"
                      onChange={(e) => {
                        const next = [...draft.prices];
                        next[i] = { ...tier, available: e.target.checked };
                        set("prices", next);
                      }}
                    />
                    Activo
                  </label>
                  <button
                    type="button"
                    aria-label={`Eliminar tramo ${i + 1}`}
                    onClick={() =>
                      set(
                        "prices",
                        draft.prices.filter((_, j) => j !== i),
                      )
                    }
                    className="inline-flex min-h-11 min-w-11 items-center justify-center border border-white/15 text-white/60 transition-colors duration-150 hover:border-rl-danger hover:text-rl-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  set("prices", [...draft.prices, { label: "", price: 0, available: false }])
                }
                className="inline-flex min-h-11 w-fit items-center gap-2 border border-white/20 px-3 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Agregar tramo
              </button>
            </div>
            <div className="mt-3 w-32">
              <label className={label} htmlFor="ev-currency">
                Moneda
              </label>
              <input
                id="ev-currency"
                className={input}
                value={draft.currency}
                onChange={(e) => set("currency", e.target.value)}
              />
            </div>
          </fieldset>

          {/* ── Textos ────────────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Textos</legend>
            <div className="flex flex-col gap-4">
              <div>
                <label className={label} htmlFor="ev-tagline">
                  Tagline
                </label>
                <input
                  id="ev-tagline"
                  className={input}
                  value={draft.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  placeholder="Puebla, ¡aquí arranca todo!"
                />
              </div>

              <div>
                <label className={label} htmlFor="ev-about">
                  Resumen
                </label>
                <textarea
                  id="ev-about"
                  className={area}
                  value={draft.about}
                  onChange={(e) => set("about", e.target.value)}
                  placeholder="Una o dos frases para las tarjetas y el hero."
                />
              </div>

              <div>
                <label className={label} htmlFor="ev-description">
                  Descripción larga
                </label>
                <textarea
                  id="ev-description"
                  className={cn(area, "min-h-40")}
                  value={draft.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Un párrafo por línea."
                  aria-describedby="ev-description-hint"
                />
                <p id="ev-description-hint" className={hint}>
                  Cada línea se publica como un párrafo aparte.
                </p>
              </div>
            </div>
          </fieldset>

          {/* ── Horarios ──────────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Horarios</legend>
            <p className="mb-2 text-xs text-white/60">Un bloque por línea: hora | etiqueta.</p>
            <div className="flex flex-col gap-2">
              {draft.schedule.map((day, i) => (
                <div key={i} className="border border-white/10 bg-white/[0.02] p-3">
                  <div className="mb-2 flex gap-2">
                    <input
                      className={input}
                      value={day.day}
                      aria-label={`Día ${i + 1}`}
                      placeholder="Sábado 12 de septiembre"
                      onChange={(e) => {
                        const next = [...draft.schedule];
                        next[i] = { ...day, day: e.target.value };
                        set("schedule", next);
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`Eliminar día ${i + 1}`}
                      onClick={() =>
                        set(
                          "schedule",
                          draft.schedule.filter((_, j) => j !== i),
                        )
                      }
                      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center border border-white/15 text-white/60 transition-colors duration-150 hover:border-rl-danger hover:text-rl-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {/* Controlado: el valor vive en el borrador desde la primera
                      tecla, así que enviar sin salir del campo ya no lo pierde. */}
                  <textarea
                    className={area}
                    aria-label={`Bloques del día ${i + 1}`}
                    value={day.waves}
                    placeholder={"07:00 | Apertura de paquetes\n08:30 | Salida bloque A"}
                    onChange={(e) => {
                      const next = [...draft.schedule];
                      next[i] = { ...day, waves: e.target.value };
                      set("schedule", next);
                    }}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => set("schedule", [...draft.schedule, { day: "", waves: "" }])}
                className="inline-flex min-h-11 w-fit items-center gap-2 border border-white/20 px-3 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Agregar día
              </button>
            </div>
          </fieldset>

          {/* ── Estado ────────────────────────────────────────────────── */}
          <fieldset className={fieldset}>
            <legend className={legend}>Estado</legend>
            <label className="flex min-h-11 w-fit items-center gap-3 border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white/70">
              <input
                type="checkbox"
                checked={draft.soldOut}
                className="h-4 w-4 accent-rl-accent-ink"
                onChange={(e) => set("soldOut", e.target.checked)}
              />
              Marcar como agotado
            </label>
          </fieldset>
        </div>

        {/* ── Acciones ────────────────────────────────────────────────── */}
        <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
          <p className="mr-auto text-xs text-white/60">
            «Destacar» se controla desde la tabla: solo puede haber un evento destacado.
          </p>
          <button
            type="button"
            onClick={requestClose}
            className="min-h-12 border border-white/20 px-5 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex min-h-12 items-center gap-2 border border-rl-accent-ink bg-rl-accent px-5 text-xs font-bold uppercase tracking-widest text-black transition-opacity duration-150 disabled:opacity-40"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear evento"}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}
