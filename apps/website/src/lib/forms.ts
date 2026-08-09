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
