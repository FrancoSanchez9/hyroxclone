-- runluv® — contenido editable: gimnasios, atletas, récords y FAQ
--
-- Las tres cosas cambian con el negocio, no con el código: un gimnasio nuevo
-- cada mes, un atleta por temporada, una pregunta cada vez que alguien la hace
-- dos veces. Tenerlas en TypeScript convertía cada cambio de marketing en un
-- deploy.
--
-- Todas comparten el patrón: lectura pública, escritura solo admin, `active`
-- para retirar sin borrar y `sort_order` para mandar en el orden de aparición.

-- ── Gimnasios afiliados ─────────────────────────────────────────────────────
create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  state text,
  address text,
  -- Los tres niveles de certificación de /gimnasios.
  level text not null default 'running_club'
    check (level in ('running_club', 'performance_centre', 'performance_academy')),
  maps_url text,
  image_url text,
  website text,
  instagram text,
  contact_email text,
  phone text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gyms_city_idx on public.gyms (city);

alter table public.gyms enable row level security;

drop policy if exists "gyms: lectura pública" on public.gyms;
create policy "gyms: lectura pública" on public.gyms for select using (true);

drop policy if exists "gyms: escritura solo admin" on public.gyms;
create policy "gyms: escritura solo admin" on public.gyms for all
  using (public.is_admin()) with check (public.is_admin());

drop trigger if exists gyms_touch_updated_at on public.gyms;
create trigger gyms_touch_updated_at before update on public.gyms
  for each row execute function public.touch_updated_at();

-- ── Atletas destacados ──────────────────────────────────────────────────────
-- Se siembra vacía a propósito. Lo que había en `routes/athletes.tsx` eran
-- atletas reales de HYROX (Hunter McIntyre, Tim Wenisch, Lauren Weeks…)
-- presentados como atletas de runluv. Migrar eso sería seguir publicando una
-- afiliación que no existe, con nombres de personas reales.
create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text,
  flag_code text, -- ISO 3166-1 alpha-2 en minúsculas, como /public/flags
  division text,
  best_mark text, -- texto: puede ser tiempo, vueltas o distancia según modalidad
  rank int,
  image_url text,
  bio text,
  instagram text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.athletes enable row level security;

drop policy if exists "athletes: lectura pública" on public.athletes;
create policy "athletes: lectura pública" on public.athletes for select using (true);

drop policy if exists "athletes: escritura solo admin" on public.athletes;
create policy "athletes: escritura solo admin" on public.athletes for all
  using (public.is_admin()) with check (public.is_admin());

drop trigger if exists athletes_touch_updated_at on public.athletes;
create trigger athletes_touch_updated_at before update on public.athletes
  for each row execute function public.touch_updated_at();

-- ── Récords ─────────────────────────────────────────────────────────────────
-- Tabla aparte y no una columna de `athletes`: un récord sobrevive a quien lo
-- puso, y quien lo tiene hoy puede no ser un atleta del roster.
create table if not exists public.athlete_records (
  id uuid primary key default gen_random_uuid(),
  division text not null,
  athlete_name text not null,
  mark text not null,
  year text,
  event_id text references public.events (id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.athlete_records enable row level security;

drop policy if exists "records: lectura pública" on public.athlete_records;
create policy "records: lectura pública" on public.athlete_records for select using (true);

drop policy if exists "records: escritura solo admin" on public.athlete_records;
create policy "records: escritura solo admin" on public.athlete_records for all
  using (public.is_admin()) with check (public.is_admin());

-- ── FAQ ─────────────────────────────────────────────────────────────────────
-- Dos tablas y no una con `category` de texto: la página tiene un navegador de
-- categorías con orden propio, y renombrar una categoría con texto suelto
-- obligaría a actualizar todas sus preguntas.
create table if not exists public.faq_categories (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  sort_order int not null default 0
);

create table if not exists public.faq_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.faq_categories (id) on delete cascade,
  question text not null,
  answer text not null,
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists faq_items_category_idx
  on public.faq_items (category_id, sort_order);

alter table public.faq_categories enable row level security;
alter table public.faq_items enable row level security;

drop policy if exists "faq_categories: lectura pública" on public.faq_categories;
create policy "faq_categories: lectura pública" on public.faq_categories for select using (true);

drop policy if exists "faq_categories: escritura solo admin" on public.faq_categories;
create policy "faq_categories: escritura solo admin" on public.faq_categories for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "faq_items: lectura pública" on public.faq_items;
create policy "faq_items: lectura pública" on public.faq_items for select using (true);

drop policy if exists "faq_items: escritura solo admin" on public.faq_items;
create policy "faq_items: escritura solo admin" on public.faq_items for all
  using (public.is_admin()) with check (public.is_admin());

drop trigger if exists faq_items_touch_updated_at on public.faq_items;
create trigger faq_items_touch_updated_at before update on public.faq_items
  for each row execute function public.touch_updated_at();

-- ── Semilla de gimnasios (lo que estaba en routes/gimnasios.tsx) ────────────
insert into public.gyms (name, city, address, level, sort_order) values
  ('Club Corredores CDMX',     'Ciudad de México', 'Bosque de Chapultepec',  'performance_centre', 1),
  ('Monterrey Run Collective', 'Monterrey',        'Parque Fundidora',       'performance_centre', 2),
  ('Guadalajara Running Club', 'Guadalajara',      'Bosque Los Colomos',     'running_club',       3),
  ('Puebla Runners',           'Puebla',           'Paseo Bravo',            'running_club',       4),
  ('León Endurance Club',      'León',             'Parque Metropolitano',   'running_club',       5),
  ('Bajío Performance',        'León',             'Blvd. Adolfo López Mateos','performance_centre', 6)
on conflict do nothing;
