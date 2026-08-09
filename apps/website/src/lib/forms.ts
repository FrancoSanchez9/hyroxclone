/**
 * Envío y lectura de los formularios públicos: contacto, voluntariado y
 * afiliación de gimnasios.
 *
 * Dos reglas que valen para los tres:
 *
 * 1. **Si no se guardó, no se dice que se envió.** Los formularios anteriores
 *    confirmaban en pantalla sin escribir en ningún lado. Aquí un fallo se
 *    propaga y la UI muestra el error, porque un "¡Gracias!" sobre un mensaje
 *    perdido es peor que un error honesto.
 * 2. **El correo también entra a `leads`**, con su origen. Es el mismo dato que
 *    ya captura el newsletter, y sirve para saber de dónde viene la demanda. Ese
 *    insert es best-effort: si falla no debe tumbar el envío principal.
 */
import { DbError, requireClient, translateDbError } from "./db";
import { getSupabase } from "./supabase";

export type ApplicationStatus = "new" | "read" | "answered" | "archived";

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  new: "Nuevo",
  read: "Leído",
  answered: "Respondido",
  archived: "Archivado",
};

/**
 * Registra el contacto como lead sin bloquear nada.
 *
 * Insert simple y no `upsert`: PostgREST traduce el upsert a
 * `ON CONFLICT DO UPDATE`, y eso exige una policy de UPDATE que `leads` no
 * tiene a propósito — nadie debería poder reescribir el origen de un lead ajeno.
 * El duplicado se maneja aquí: correo y teléfono son únicos por separado, y
 * quien escribe dos veces devuelve 23505, que no es un error que reportar.
 */
async function captureLead(
  contacto: { email?: string; phone?: string },
  source: string,
  city?: string,
) {
  const email = contacto.email?.trim().toLowerCase() || null;
  const phone = contacto.phone?.trim() || null;
  // Sin forma de contactarlo no es un lead, y la base lo rechazaría igual.
  if (!email && !phone) return;

  try {
    const supabase = await getSupabase();
    if (!supabase) return;
    const { error } = await supabase.from("leads").insert({ email, phone, source, city });
    if (error && error.code !== "23505") {
      console.warn("[forms] no se pudo registrar el lead", error);
    }
  } catch (error) {
    console.warn("[forms] no se pudo registrar el lead", error);
  }
}

// ── Validación compartida ───────────────────────────────────────────────────

/**
 * Un correo se valida con una forma mínima y honesta: hay algo, hay arroba, y
 * hay un punto en el dominio. No se persigue el RFC 5322 — lo único que importa
 * es que `asdf` no pase por correo y que una dirección real nunca sea rechazada.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** `undefined` significa válido; un string es el mensaje que ve la persona. */
export type FieldError = string | undefined;

export function validateName(value: string): FieldError {
  const clean = value.trim();
  if (!clean) return "Escribe tu nombre.";
  if (clean.length < 2) return "Escribe tu nombre completo.";
  return undefined;
}

export function validateEmail(value: string): FieldError {
  const clean = value.trim();
  if (!clean) return "Escribe tu correo electrónico.";
  if (!EMAIL_PATTERN.test(clean)) return "Ingresa un correo electrónico válido.";
  return undefined;
}

/**
 * Teléfono mexicano: diez dígitos. Se cuentan dígitos y no caracteres para no
 * castigar a quien escribe con espacios, guiones o lada internacional.
 */
export function validatePhone(value: string, required = false): FieldError {
  const clean = value.trim();
  if (!clean) return required ? "Escribe tu teléfono." : undefined;
  const digits = clean.replace(/\D/g, "");
  if (digits.length < 10) return "Ingresa un teléfono a 10 dígitos.";
  if (digits.length > 15) return "Revisa el teléfono: tiene demasiados dígitos.";
  return undefined;
}

export function validateRequired(value: string, message: string): FieldError {
  return value.trim() ? undefined : message;
}

export function validateMessage(value: string, min = 10): FieldError {
  const clean = value.trim();
  if (!clean) return "Escribe tu mensaje.";
  if (clean.length < min) return `Cuéntanos un poco más (al menos ${min} caracteres).`;
  return undefined;
}

/**
 * Primer mensaje legible de `field.state.meta.errors` de TanStack Form, que es
 * un arreglo heterogéneo (strings de nuestros validadores, objetos de un
 * schema). Devuelve `undefined` si no hay nada que mostrar.
 */
export function firstFieldError(errors: readonly unknown[]): FieldError {
  for (const error of errors) {
    if (typeof error === "string" && error.trim()) return error;
    if (error && typeof error === "object" && "message" in error) {
      const { message } = error as { message?: unknown };
      if (typeof message === "string" && message.trim()) return message;
    }
  }
  return undefined;
}

// ── Envío (público) ─────────────────────────────────────────────────────────

export interface ContactInput {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}

export async function submitContactMessage(input: ContactInput): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("contact_messages").insert({
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone?.trim() || null,
    subject: input.subject?.trim() || null,
    message: input.message.trim(),
  });
  if (error) throw translateDbError(error);
  await captureLead({ email: input.email }, "contacto");
}

export interface VolunteerInput {
  name: string;
  email: string;
  phone?: string;
  eventId?: string;
  experience?: string;
}

export async function submitVolunteerApplication(input: VolunteerInput): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("volunteer_applications").insert({
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone?.trim() || null,
    event_id: input.eventId || null,
    experience: input.experience?.trim() || null,
  });
  if (error) throw translateDbError(error);
  await captureLead({ email: input.email, phone: input.phone }, "voluntario");
}

export interface GymInput {
  gymName: string;
  manager: string;
  email: string;
  phone?: string;
  city: string;
  interest: string;
  members?: string;
  message?: string;
}

export async function submitGymApplication(input: GymInput): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("gym_applications").insert({
    gym_name: input.gymName.trim(),
    manager: input.manager.trim(),
    email: input.email.trim(),
    phone: input.phone?.trim() || null,
    city: input.city.trim(),
    interest: input.interest.trim(),
    members: input.members?.trim() || null,
    message: input.message?.trim() || null,
  });
  if (error) throw translateDbError(error);
  await captureLead({ email: input.email, phone: input.phone }, "gimnasio", input.city.trim());
}

export interface NewsletterInput {
  email: string;
  city: string;
}

/**
 * Suscripción al newsletter.
 *
 * Antes esto escribía en `localStorage` y disparaba un insert fire-and-forget
 * cuyo error moría en un `console.warn`, mientras la pantalla confirmaba la
 * suscripción pasara lo que pasara. Ahora se espera la respuesta y un fallo se
 * propaga: `localStorage` no es una lista de correos.
 *
 * El 23505 sí es éxito: significa que ese correo ya estaba suscrito, y para
 * quien se suscribe el resultado es exactamente el mismo.
 */
export async function subscribeNewsletter(input: NewsletterInput): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("leads").insert({
    email: input.email.trim().toLowerCase(),
    city: input.city.trim(),
    source: "newsletter",
  });
  if (error && error.code !== "23505") throw translateDbError(error);
}

/** Mensaje para el usuario final: nunca un código de Postgres. */
export function submitErrorMessage(error: unknown): string {
  if (error instanceof DbError) return error.message;
  return "No pudimos enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo.";
}

// ── Lectura (panel de admin) ────────────────────────────────────────────────

export type InboxKind = "contacto" | "voluntario" | "gimnasio";

export interface InboxEntry {
  id: string;
  kind: InboxKind;
  title: string; // quién escribe
  email: string;
  phone: string | null;
  /** Pares etiqueta/valor propios de cada formulario. */
  details: { label: string; value: string }[];
  body: string | null;
  status: ApplicationStatus;
  createdAt: string;
}

const TABLE: Record<InboxKind, string> = {
  contacto: "contact_messages",
  voluntario: "volunteer_applications",
  gimnasio: "gym_applications",
};

interface ContactRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: ApplicationStatus;
  created_at: string;
}

interface VolunteerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  event_id: string | null;
  experience: string | null;
  status: ApplicationStatus;
  created_at: string;
}

interface GymRow {
  id: string;
  gym_name: string;
  manager: string;
  email: string;
  phone: string | null;
  city: string;
  interest: string;
  members: string | null;
  message: string | null;
  status: ApplicationStatus;
  created_at: string;
}

export async function listInbox(kind: InboxKind): Promise<InboxEntry[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from(TABLE[kind])
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw translateDbError(error);

  if (kind === "contacto") {
    return (data as ContactRow[]).map((r) => ({
      id: r.id,
      kind,
      title: r.name,
      email: r.email,
      phone: r.phone,
      details: r.subject ? [{ label: "Asunto", value: r.subject }] : [],
      body: r.message,
      status: r.status,
      createdAt: r.created_at,
    }));
  }

  if (kind === "voluntario") {
    return (data as VolunteerRow[]).map((r) => ({
      id: r.id,
      kind,
      title: r.name,
      email: r.email,
      phone: r.phone,
      details: r.event_id ? [{ label: "Evento", value: r.event_id }] : [],
      body: r.experience,
      status: r.status,
      createdAt: r.created_at,
    }));
  }

  return (data as GymRow[]).map((r) => ({
    id: r.id,
    kind,
    title: r.gym_name,
    email: r.email,
    phone: r.phone,
    details: [
      { label: "Responsable", value: r.manager },
      { label: "Ciudad", value: r.city },
      { label: "Interés", value: r.interest },
      ...(r.members ? [{ label: "Miembros", value: r.members }] : []),
    ],
    body: r.message,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function setInboxStatus(
  kind: InboxKind,
  id: string,
  status: ApplicationStatus,
): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from(TABLE[kind]).update({ status }).eq("id", id);
  if (error) throw translateDbError(error);
}

/** Cuántos sin abrir por bandeja, para el badge de la pestaña. */
export async function countNew(): Promise<Record<InboxKind, number>> {
  const supabase = await requireClient();
  const kinds: InboxKind[] = ["contacto", "voluntario", "gimnasio"];

  const counts = await Promise.all(
    kinds.map(async (kind) => {
      const { count, error } = await supabase
        .from(TABLE[kind])
        .select("id", { count: "exact", head: true })
        .eq("status", "new");
      if (error) throw translateDbError(error);
      return [kind, count ?? 0] as const;
    }),
  );

  return Object.fromEntries(counts) as Record<InboxKind, number>;
}
