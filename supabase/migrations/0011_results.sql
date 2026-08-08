-- runluv® — resultados oficiales
--
-- El ranking vivía en `data/results.ts` con datos de demo de HYROX: ocho
-- estaciones (SkiErg, Sled, Wall Balls) y nombres como "2026 Stockholm". Nada
-- de eso corresponde a runluv, donde se corre en autódromo y cada modalidad se
-- gana de forma distinta:
--
--   La Última Vuelta  → eliminación; gana el último en pie. Métrica: vueltas.
--   Cada Paso Cuenta  → 4 horas; gana quien acumule más. Métrica: distancia.
--   5K / 10K          → clásica; gana el menor tiempo. Métrica: tiempo.
--
-- Por eso las tres métricas son columnas propias y nulables en vez de una sola
-- "marca" genérica: cada una se ordena distinto, y meterlas en un jsonb haría
-- imposible ordenar el ranking en la base.
--
-- El detalle por vuelta sí va en jsonb: se muestra al abrir un resultado, nunca
-- se filtra ni se ordena por él.

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events (id) on delete cascade,

  -- Cómo se corrió
  division text not null,   -- 'La Última Vuelta' | 'Cada Paso Cuenta' | '5K' | '10K'
  category text,            -- 'Femenil 30-34', 'Teams', 'Elite'…
  format text not null default 'individual'
    check (format in ('individual', 'doubles', 'team', 'corporate')),

  -- Quién
  rank int check (rank is null or rank > 0),
  bib int,
  first_name text,
  last_name text,
  -- En Doubles/Teams el "corredor" es el equipo; los nombres individuales
  -- pueden ir vacíos y este es el que se muestra.
  team_name text,
  gender text check (gender is null or gender in ('F', 'M', 'X')),
  age_group text,
  club text,
  nationality text,

  -- Marca — solo una aplica según la modalidad
  total_seconds int check (total_seconds is null or total_seconds >= 0),
  laps int check (laps is null or laps >= 0),
  distance_m int check (distance_m is null or distance_m >= 0),

  -- Estado deportivo: un DNF no es un tiempo faltante, es un resultado.
  status text not null default 'finished'
    check (status in ('finished', 'dnf', 'dns', 'dq')),
  -- En La Última Vuelta: en qué vuelta quedó fuera.
  eliminated_lap int,

  splits jsonb, -- [{ "lap": 1, "seconds": 812 }, …]
  notes text,

  created_at timestamptz not null default now(),

  -- Un dorsal no puede repetirse dentro de la misma división de un evento. Es
  -- la protección real contra importar el mismo CSV dos veces.
  unique (event_id, division, bib)
);

-- El ranking siempre se consulta por evento + división, ordenado por posición.
create index if not exists results_event_division_idx
  on public.results (event_id, division, rank);

create index if not exists results_name_idx
  on public.results (last_name, first_name);

alter table public.results enable row level security;

-- Los resultados son públicos: es media razón por la que la gente vuelve al sitio.
drop policy if exists "results: lectura pública" on public.results;
create policy "results: lectura pública"
  on public.results for select
  using (true);

drop policy if exists "results: escritura solo admin" on public.results;
create policy "results: escritura solo admin"
  on public.results for all
  using (public.is_admin())
  with check (public.is_admin());

-- ── Qué eventos tienen resultados publicados ────────────────────────────────
-- La página de ranking necesita saber qué ofrecer en el selector sin traerse
-- todas las filas para averiguarlo.
create or replace view public.result_events
with (security_invoker = true) as
select
  r.event_id,
  e.name as event_name,
  e.city,
  e.date,
  r.division,
  count(*) as entries
from public.results r
join public.events e on e.id = r.event_id
group by r.event_id, e.name, e.city, e.date, r.division;

-- ── Reemplazo atómico al importar ───────────────────────────────────────────
-- Importar es "estos son los resultados de esta división": si se corrige el
-- archivo y se vuelve a subir, lo viejo se va. Borrar e insertar por separado
-- dejaría la página pública sin resultados en medio de la operación, así que
-- va en una sola transacción.
create or replace function public.replace_results(
  p_event_id text,
  p_division text,
  p_rows jsonb
)
returns int
language plpgsql
security invoker -- el RLS de `results` decide; no hay privilegio extra aquí
set search_path = ''
as $$
declare
  inserted int;
begin
  -- El RLS ya impide escribir, pero sin esta guarda una llamada con lista vacía
  -- pasaba como no-op silencioso y devolvía 200. Una función que solo debe usar
  -- el admin tiene que decirlo.
  if not public.is_admin() then
    raise exception 'Solo un administrador puede publicar resultados'
      using errcode = '42501';
  end if;

  delete from public.results
  where event_id = p_event_id and division = p_division;

  insert into public.results (
    event_id, division, category, format, rank, bib, first_name, last_name,
    team_name, gender, age_group, club, nationality, total_seconds, laps,
    distance_m, status, eliminated_lap, splits, notes
  )
  select
    p_event_id,
    p_division,
    nullif(row_data ->> 'category', ''),
    coalesce(nullif(row_data ->> 'format', ''), 'individual'),
    (row_data ->> 'rank')::int,
    (row_data ->> 'bib')::int,
    nullif(row_data ->> 'first_name', ''),
    nullif(row_data ->> 'last_name', ''),
    nullif(row_data ->> 'team_name', ''),
    nullif(row_data ->> 'gender', ''),
    nullif(row_data ->> 'age_group', ''),
    nullif(row_data ->> 'club', ''),
    nullif(row_data ->> 'nationality', ''),
    (row_data ->> 'total_seconds')::int,
    (row_data ->> 'laps')::int,
    (row_data ->> 'distance_m')::int,
    coalesce(nullif(row_data ->> 'status', ''), 'finished'),
    (row_data ->> 'eliminated_lap')::int,
    row_data -> 'splits',
    nullif(row_data ->> 'notes', '')
  from jsonb_array_elements(p_rows) as row_data;

  get diagnostics inserted = row_count;
  return inserted;
end;
$$;
