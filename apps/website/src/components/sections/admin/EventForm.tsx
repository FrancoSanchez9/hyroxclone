/**
 * Alta y edición de eventos para /admin.
 *
 * Escribe directo a Supabase con la sesión del admin: el RLS de `events` es la
 * autorización real, así que no hace falta un backend intermedio. Si un usuario
 * sin rol abriera este formulario, guardar fallaría con 42501 — no es una
 * pantalla protegida por cortesía.
 */
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import type { PriceTier, RunluvEvent, ScheduleDay } from "@/data/events";
import { divisions } from "@/data/events";
import { saveEvent, uploadEventImage, type EventKind } from "@/lib/events";
import { DbError } from "@/lib/db";
import { cn } from "@/lib/utils";
import { ACCENT_INK } from "@/lib/theme";

const label = "mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-white/50";
const input =
  "min-h-11 w-full border border-white/15 bg-white/[0.04] px-3 text-sm text-white outline-none transition-colors duration-150 placeholder:text-white/25 hover:border-white/30 focus:border-rl-accent-ink";
const area = `${input} min-h-28 py-2.5 leading-relaxed`;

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
  schedule: ScheduleDay[];
  spotsLeft: string;
  soldOut: boolean;
  mapsUrl: string;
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
    schedule: event?.schedule ?? [],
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
    schedule: draft.schedule.length ? draft.schedule : undefined,
    mapsUrl: draft.mapsUrl.trim() || undefined,
  };
}

function validate(draft: Draft): string | null {
  if (!draft.id.trim()) return "Falta el identificador (slug).";
  if (!SLUG.test(draft.id.trim())) {
    return "El identificador solo admite minúsculas, números y guiones (ej. puebla-2027).";
  }
  if (!draft.name.trim()) return "Falta el nombre del evento.";
  if (!draft.city.trim()) return "Falta la ciudad.";
  if (!draft.venue.trim()) return "Falta la sede.";
  if (!draft.date) return "Falta la fecha.";
  if (draft.endDate && draft.endDate < draft.date) {
    return "La fecha de cierre es anterior a la de inicio.";
  }
  if (draft.spotsLeft !== "" && Number(draft.spotsLeft) < 0) {
    return "El cupo no puede ser negativo.";
  }
  if (draft.prices.some((p) => p.label.trim() && p.price < 0)) {
    return "Hay un precio negativo.";
  }
  return null;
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
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate(draft);
    if (problem) {
      toast.error(problem);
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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-8">
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-3xl border border-white/15 bg-rl-surface-canvas p-6 sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2
            className="text-2xl uppercase leading-none text-white sm:text-3xl"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            {isEdit ? `Editar ${event.name}` : "Nuevo evento"}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="border border-white/15 p-2 text-white/50 transition-colors duration-150 hover:border-white/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-5">
          {/* ── Identidad ─────────────────────────────────────────────── */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="ev-name">
                Nombre *
              </label>
              <input
                id="ev-name"
                className={input}
                value={draft.name}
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
                onChange={(e) => set("id", e.target.value)}
                placeholder="puebla-2027"
                aria-describedby="ev-id-hint"
              />
              <p id="ev-id-hint" className="mt-1 text-[11px] text-white/35">
                {isEdit
                  ? "No se puede cambiar: es la URL pública y liga las inscripciones."
                  : `Quedará en /eventos/${draft.id || "…"}`}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={label} htmlFor="ev-city">
                Ciudad *
              </label>
              <input
                id="ev-city"
                className={input}
                value={draft.city}
                onChange={(e) => set("city", e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={label} htmlFor="ev-venue">
                Sede *
              </label>
              <input
                id="ev-venue"
                className={input}
                value={draft.venue}
                onChange={(e) => set("venue", e.target.value)}
                placeholder="Autódromo…"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className={label} htmlFor="ev-date">
                Fecha *
              </label>
              <input
                id="ev-date"
                type="date"
                className={input}
                value={draft.date}
                onChange={(e) => set("date", e.target.value)}
              />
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
                onChange={(e) => set("endDate", e.target.value)}
              />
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
                onChange={(e) => set("spotsLeft", e.target.value)}
                placeholder="Sin límite"
              />
            </div>
            <div>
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
          </div>

          {/* ── Imagen ────────────────────────────────────────────────── */}
          <div>
            <span className={label}>Imagen</span>
            <div className="flex flex-wrap items-start gap-4 border border-white/10 bg-white/[0.02] p-4">
              {draft.imageUrl ? (
                <img
                  src={draft.imageUrl}
                  alt="Vista previa"
                  className="h-24 w-40 shrink-0 border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-24 w-40 shrink-0 items-center justify-center border border-dashed border-white/15 text-[11px] text-white/30">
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
                    className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white disabled:opacity-40"
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploading ? "Subiendo…" : "Subir imagen"}
                  </button>
                  {draft.imageUrl && (
                    <button
                      type="button"
                      onClick={() => set("imageUrl", "")}
                      className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white/40 transition-colors duration-150 hover:border-white/50 hover:text-white"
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
                />
                <p className="text-[11px] text-white/35">
                  WebP, JPG, PNG o AVIF. Máximo 5 MB. Se recomienda 1200×700.
                </p>
              </div>
            </div>
          </div>

          {/* ── Categorías ────────────────────────────────────────────── */}
          <div>
            <span className={label}>Categorías</span>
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
                      "border px-3 py-2 text-[11px] font-bold uppercase tracking-widest transition-colors duration-150 active:scale-[0.96]",
                      on
                        ? "border-rl-accent-ink bg-rl-accent text-black"
                        : "border-white/15 text-white/50 hover:border-white/40 hover:text-white",
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Precios ───────────────────────────────────────────────── */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={cn(label, "mb-0")}>Precios</span>
              <span className="text-[11px] text-white/35">
                El sitio cobra el primer tramo marcado como disponible.
              </span>
            </div>
            <div className="flex flex-col gap-2">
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
                  <label className="flex items-center gap-2 whitespace-nowrap px-1 text-[11px] font-bold uppercase tracking-widest text-white/50">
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
                    className="border border-white/15 p-2 text-white/40 transition-colors duration-150 hover:border-red-500/60 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  set("prices", [...draft.prices, { label: "", price: 0, available: false }])
                }
                className="inline-flex w-fit items-center gap-2 border border-white/20 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar tramo
              </button>
            </div>
            <div className="mt-2 w-32">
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
          </div>

          {/* ── Textos ────────────────────────────────────────────────── */}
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
            />
            <p className="mt-1 text-[11px] text-white/35">
              Cada línea se publica como un párrafo aparte.
            </p>
          </div>

          {/* ── Horarios ──────────────────────────────────────────────── */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={cn(label, "mb-0")}>Horarios</span>
              <span className="text-[11px] text-white/35">
                Un bloque por línea: hora | etiqueta
              </span>
            </div>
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
                      className="shrink-0 border border-white/15 p-2 text-white/40 transition-colors duration-150 hover:border-red-500/60 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    className={area}
                    aria-label={`Bloques del día ${i + 1}`}
                    defaultValue={wavesToText(day.waves)}
                    placeholder={"07:00 | Apertura de paquetes\n08:30 | Salida bloque A"}
                    onBlur={(e) => {
                      const next = [...draft.schedule];
                      next[i] = { ...day, waves: parseWaves(e.target.value) };
                      set("schedule", next);
                    }}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => set("schedule", [...draft.schedule, { day: "", waves: [] }])}
                className="inline-flex w-fit items-center gap-2 border border-white/20 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar día
              </button>
            </div>
          </div>

          {/* ── Estado ────────────────────────────────────────────────── */}
          <label className="flex w-fit items-center gap-3 border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white/70">
            <input
              type="checkbox"
              checked={draft.soldOut}
              className="h-4 w-4 accent-rl-accent-ink"
              onChange={(e) => set("soldOut", e.target.checked)}
            />
            Marcar como agotado
          </label>
        </div>

        {/* ── Acciones ────────────────────────────────────────────────── */}
        <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
          <p className="mr-auto text-[11px] text-white/35">
            «Destacar» se controla desde la tabla: solo puede haber un evento destacado.
          </p>
          <button
            type="button"
            onClick={onCancel}
            className="border border-white/20 px-5 py-3 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex items-center gap-2 border px-5 py-3 text-xs font-bold uppercase tracking-widest text-black transition-opacity duration-150 disabled:opacity-40"
            style={{ background: ACCENT_INK, borderColor: ACCENT_INK }}
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear evento"}
          </button>
        </div>
      </form>
    </div>
  );
}
