/**
 * Contenido editable: gimnasios afiliados, atletas, récords y FAQ.
 *
 * Mismo trato que los eventos: la base manda, y si no responde el sitio público
 * cae al contenido estático en vez de quedarse en blanco. El panel de admin
 * nunca usa ese respaldo — ahí un dato que no está en la base invita a editar
 * filas que no existen.
 */
import { requireClient, translateDbError } from "./db";
import { getSupabase } from "./supabase";
import { faqData, type FAQCategory } from "@/data/faq";

// ── Gimnasios ───────────────────────────────────────────────────────────────

export type GymLevel = "running_club" | "performance_centre" | "performance_academy";

/** Las etiquetas que ve el público, y que la página usa como filtros. */
export const GYM_LEVEL_LABEL: Record<GymLevel, string> = {
  running_club: "Running Club",
  performance_centre: "Performance Centre",
  performance_academy: "Performance Academy",
};

export interface Gym {
  id: string;
  name: string;
  city: string;
  state: string | null;
  address: string | null;
  level: GymLevel;
  mapsUrl: string | null;
  imageUrl: string | null;
  website: string | null;
  instagram: string | null;
  contactEmail: string | null;
  phone: string | null;
  active: boolean;
  sortOrder: number;
}

interface GymRow {
  id: string;
  name: string;
  city: string;
  state: string | null;
  address: string | null;
  level: GymLevel;
  maps_url: string | null;
  image_url: string | null;
  website: string | null;
  instagram: string | null;
  contact_email: string | null;
  phone: string | null;
  active: boolean;
  sort_order: number;
}

const toGym = (r: GymRow): Gym => ({
  id: r.id,
  name: r.name,
  city: r.city,
  state: r.state,
  address: r.address,
  level: r.level,
  mapsUrl: r.maps_url,
  imageUrl: r.image_url,
  website: r.website,
  instagram: r.instagram,
  contactEmail: r.contact_email,
  phone: r.phone,
  active: r.active,
  sortOrder: r.sort_order,
});

const GYM_COLUMNS =
  "id, name, city, state, address, level, maps_url, image_url, website, instagram, contact_email, phone, active, sort_order";

/** Solo los activos, para el directorio público. Nunca lanza. */
export async function getGyms(): Promise<Gym[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("gyms")
    .select(GYM_COLUMNS)
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (error || !data) {
    console.warn("[content] no se pudieron leer los gimnasios", error);
    return [];
  }
  return (data as GymRow[]).map(toGym);
}

/** Todos, incluidos los retirados. Propaga el error. */
export async function listGyms(): Promise<Gym[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("gyms")
    .select(GYM_COLUMNS)
    .order("sort_order", { ascending: true });
  if (error) throw translateDbError(error);
  return (data as GymRow[]).map(toGym);
}

export type GymInput = Omit<Gym, "id"> & { id?: string };

export async function saveGym(gym: GymInput): Promise<void> {
  const supabase = await requireClient();
  const row = {
    ...(gym.id ? { id: gym.id } : {}),
    name: gym.name.trim(),
    city: gym.city.trim(),
    state: gym.state?.trim() || null,
    address: gym.address?.trim() || null,
    level: gym.level,
    maps_url: gym.mapsUrl?.trim() || null,
    image_url: gym.imageUrl?.trim() || null,
    website: gym.website?.trim() || null,
    instagram: gym.instagram?.trim() || null,
    contact_email: gym.contactEmail?.trim() || null,
    phone: gym.phone?.trim() || null,
    active: gym.active,
    sort_order: gym.sortOrder,
  };
  const { error } = await supabase.from("gyms").upsert(row);
  if (error) throw translateDbError(error);
}

export async function deleteGym(id: string): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("gyms").delete().eq("id", id);
  if (error) throw translateDbError(error);
}

// ── Atletas y récords ───────────────────────────────────────────────────────

export interface Athlete {
  id: string;
  name: string;
  country: string | null;
  flagCode: string | null;
  division: string | null;
  bestMark: string | null;
  rank: number | null;
  imageUrl: string | null;
  bio: string | null;
  instagram: string | null;
  active: boolean;
  sortOrder: number;
}

interface AthleteRow {
  id: string;
  name: string;
  country: string | null;
  flag_code: string | null;
  division: string | null;
  best_mark: string | null;
  rank: number | null;
  image_url: string | null;
  bio: string | null;
  instagram: string | null;
  active: boolean;
  sort_order: number;
}

const toAthlete = (r: AthleteRow): Athlete => ({
  id: r.id,
  name: r.name,
  country: r.country,
  flagCode: r.flag_code,
  division: r.division,
  bestMark: r.best_mark,
  rank: r.rank,
  imageUrl: r.image_url,
  bio: r.bio,
  instagram: r.instagram,
  active: r.active,
  sortOrder: r.sort_order,
});

const ATHLETE_COLUMNS =
  "id, name, country, flag_code, division, best_mark, rank, image_url, bio, instagram, active, sort_order";

export async function getAthletes(): Promise<Athlete[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("athletes")
    .select(ATHLETE_COLUMNS)
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (error || !data) {
    console.warn("[content] no se pudieron leer los atletas", error);
    return [];
  }
  return (data as AthleteRow[]).map(toAthlete);
}

export async function listAthletes(): Promise<Athlete[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("athletes")
    .select(ATHLETE_COLUMNS)
    .order("sort_order", { ascending: true });
  if (error) throw translateDbError(error);
  return (data as AthleteRow[]).map(toAthlete);
}

export type AthleteInput = Omit<Athlete, "id"> & { id?: string };

export async function saveAthlete(a: AthleteInput): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("athletes").upsert({
    ...(a.id ? { id: a.id } : {}),
    name: a.name.trim(),
    country: a.country?.trim() || null,
    flag_code: a.flagCode?.trim().toLowerCase() || null,
    division: a.division?.trim() || null,
    best_mark: a.bestMark?.trim() || null,
    rank: a.rank,
    image_url: a.imageUrl?.trim() || null,
    bio: a.bio?.trim() || null,
    instagram: a.instagram?.trim() || null,
    active: a.active,
    sort_order: a.sortOrder,
  });
  if (error) throw translateDbError(error);
}

export async function deleteAthlete(id: string): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("athletes").delete().eq("id", id);
  if (error) throw translateDbError(error);
}

export interface AthleteRecord {
  id: string;
  division: string;
  athleteName: string;
  mark: string;
  year: string | null;
  sortOrder: number;
}

interface RecordRow {
  id: string;
  division: string;
  athlete_name: string;
  mark: string;
  year: string | null;
  sort_order: number;
}

const toRecord = (r: RecordRow): AthleteRecord => ({
  id: r.id,
  division: r.division,
  athleteName: r.athlete_name,
  mark: r.mark,
  year: r.year,
  sortOrder: r.sort_order,
});

export async function getRecords(): Promise<AthleteRecord[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("athlete_records")
    .select("id, division, athlete_name, mark, year, sort_order")
    .order("sort_order", { ascending: true });
  if (error || !data) return [];
  return (data as RecordRow[]).map(toRecord);
}

export async function saveRecord(r: Omit<AthleteRecord, "id"> & { id?: string }): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("athlete_records").upsert({
    ...(r.id ? { id: r.id } : {}),
    division: r.division.trim(),
    athlete_name: r.athleteName.trim(),
    mark: r.mark.trim(),
    year: r.year?.trim() || null,
    sort_order: r.sortOrder,
  });
  if (error) throw translateDbError(error);
}

export async function deleteRecord(id: string): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("athlete_records").delete().eq("id", id);
  if (error) throw translateDbError(error);
}

// ── FAQ ─────────────────────────────────────────────────────────────────────

export interface FaqItem {
  id: string;
  categoryId: string;
  question: string;
  answer: string;
  sortOrder: number;
  active: boolean;
}

export interface FaqCategoryRow {
  id: string;
  title: string;
  sortOrder: number;
}

/**
 * El FAQ agrupado como lo espera la página. Si la tabla está vacía o falla,
 * devuelve `data/faq.ts` — 58 preguntas ya escritas que no deberían desaparecer
 * del sitio por un problema de base.
 */
export async function getFaq(): Promise<FAQCategory[]> {
  const supabase = await getSupabase();
  if (!supabase) return faqData;

  const [cats, items] = await Promise.all([
    supabase.from("faq_categories").select("id, title, sort_order").order("sort_order"),
    supabase
      .from("faq_items")
      .select("id, category_id, question, answer, sort_order, active")
      .eq("active", true)
      .order("sort_order"),
  ]);

  if (cats.error || items.error || !cats.data?.length) {
    if (cats.error || items.error) {
      console.warn(
        "[content] no se pudo leer el FAQ; se usa el respaldo",
        cats.error ?? items.error,
      );
    }
    return faqData;
  }

  const byCategory = new Map<string, { question: string; answer: string }[]>();
  for (const item of items.data as { category_id: string; question: string; answer: string }[]) {
    const list = byCategory.get(item.category_id) ?? [];
    list.push({ question: item.question, answer: item.answer });
    byCategory.set(item.category_id, list);
  }

  return (
    (cats.data as { id: string; title: string }[])
      .map((c) => ({ title: c.title, items: byCategory.get(c.id) ?? [] }))
      // Una categoría sin preguntas activas no tiene por qué salir en el navegador.
      .filter((c) => c.items.length > 0)
  );
}

export async function listFaqCategories(): Promise<FaqCategoryRow[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("faq_categories")
    .select("id, title, sort_order")
    .order("sort_order");
  if (error) throw translateDbError(error);
  return (data as { id: string; title: string; sort_order: number }[]).map((c) => ({
    id: c.id,
    title: c.title,
    sortOrder: c.sort_order,
  }));
}

export async function listFaqItems(): Promise<FaqItem[]> {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("faq_items")
    .select("id, category_id, question, answer, sort_order, active")
    .order("sort_order");
  if (error) throw translateDbError(error);
  return (
    data as {
      id: string;
      category_id: string;
      question: string;
      answer: string;
      sort_order: number;
      active: boolean;
    }[]
  ).map((i) => ({
    id: i.id,
    categoryId: i.category_id,
    question: i.question,
    answer: i.answer,
    sortOrder: i.sort_order,
    active: i.active,
  }));
}

export async function saveFaqItem(item: {
  id?: string;
  categoryId: string;
  question: string;
  answer: string;
  sortOrder: number;
  active: boolean;
}): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("faq_items").upsert({
    ...(item.id ? { id: item.id } : {}),
    category_id: item.categoryId,
    question: item.question.trim(),
    answer: item.answer.trim(),
    sort_order: item.sortOrder,
    active: item.active,
  });
  if (error) throw translateDbError(error);
}

export async function deleteFaqItem(id: string): Promise<void> {
  const supabase = await requireClient();
  const { error } = await supabase.from("faq_items").delete().eq("id", id);
  if (error) throw translateDbError(error);
}

export async function saveFaqCategory(title: string, sortOrder: number, id?: string) {
  const supabase = await requireClient();
  const { error } = await supabase
    .from("faq_categories")
    .upsert({ ...(id ? { id } : {}), title: title.trim(), sort_order: sortOrder });
  if (error) throw translateDbError(error);
}

/**
 * Carga inicial: sube a la base las 58 preguntas que hoy viven en
 * `data/faq.ts`. Es de un solo uso — solo corre si la tabla está vacía, para
 * que un segundo clic no duplique todo el FAQ.
 */
export async function seedFaqFromStatic(): Promise<number> {
  const supabase = await requireClient();

  const { count, error: countError } = await supabase
    .from("faq_categories")
    .select("id", { count: "exact", head: true });
  if (countError) throw translateDbError(countError);
  if ((count ?? 0) > 0) return 0;

  const { data: cats, error: catError } = await supabase
    .from("faq_categories")
    .insert(faqData.map((c, i) => ({ title: c.title, sort_order: i + 1 })))
    .select("id, title");
  if (catError) throw translateDbError(catError);

  const idByTitle = new Map((cats as { id: string; title: string }[]).map((c) => [c.title, c.id]));

  const items = faqData.flatMap((c) =>
    c.items.map((item, i) => ({
      category_id: idByTitle.get(c.title)!,
      question: item.question,
      answer: item.answer,
      sort_order: i + 1,
    })),
  );

  const { error: itemError } = await supabase.from("faq_items").insert(items);
  if (itemError) throw translateDbError(itemError);

  return items.length;
}
