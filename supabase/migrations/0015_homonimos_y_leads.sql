-- runluv® — detector de homónimos en el ranking, y leads que aceptan teléfono

-- ── 1. Conflictos de identidad en el acumulado de temporada ────────────────
-- El acumulado empareja corredores entre sedes por nombre normalizado, así que
-- falla de dos maneras opuestas y ninguna se nota sola:
--   FUSIÓN: dos personas distintas que se llaman igual suman puntos como una.
--   FRAGMENTACIÓN: la misma persona escrita distinto en dos sedes cuenta doble.
-- Esta función las saca a la luz para que el admin las revise; corregir se hace
-- con results.person_key, que ya existe como override manual.
create or replace function public.admin_runner_conflicts()
returns table (
  tipo text,
  person_key text,
  nombres text[],
  eventos text[],
  dorsales int[],
  filas bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede revisar conflictos de corredores'
      using errcode = '42501';
  end if;

  return query
  -- Sospecha de FUSIÓN: una misma clave con dos dorsales distintos dentro del
  -- MISMO evento. Una persona no corre dos veces la misma división con dos
  -- dorsales, así que son dos personas compartiendo nombre.
  select
    'fusion'::text,
    p.person_key,
    array_agg(distinct p.nombre),
    array_agg(distinct p.event_id),
    array_agg(distinct p.bib),
    count(*)
  from public.season_event_points p
  where p.bib is not null
  group by p.person_key
  having count(distinct (p.event_id, p.bib)) > count(distinct p.event_id)

  union all

  -- Sospecha de FRAGMENTACIÓN: claves distintas que comparten apellido y la
  -- inicial del nombre. "Jose Perez" en Puebla y "José Pérez" en León serían dos
  -- claves donde debería haber una.
  select
    'fragmentacion'::text,
    min(p.person_key),
    array_agg(distinct p.nombre),
    array_agg(distinct p.event_id),
    array_agg(distinct p.bib),
    count(*)
  from public.season_event_points p
  group by split_part(p.person_key, '|', 1), left(split_part(p.person_key, '|', 2), 1)
  having count(distinct p.person_key) > 1
     and max(p.person_key) <> min(p.person_key);
end;
$$;

revoke execute on function public.admin_runner_conflicts() from public;
grant execute on function public.admin_runner_conflicts() to authenticated;

-- ── 2. leads: aceptar a quien solo deja teléfono ───────────────────────────
-- `email` era la llave primaria, así que un corredor que entra por teléfono no
-- podía registrarse como lead: quedaba fuera del embudo por una decisión de
-- esquema tomada cuando el correo era el único identificador que existía.
--
-- Se cambia a un id propio y se conserva la unicidad de correo y teléfono por
-- separado, con índices parciales para que varios leads sin correo (o sin
-- teléfono) no choquen entre sí.
alter table public.leads add column if not exists id uuid default gen_random_uuid();
alter table public.leads add column if not exists phone text;

update public.leads set id = gen_random_uuid() where id is null;
alter table public.leads alter column id set not null;

alter table public.leads drop constraint if exists leads_pkey cascade;
alter table public.leads add primary key (id);

alter table public.leads alter column email drop not null;

drop index if exists leads_email_key;
create unique index if not exists leads_email_key on public.leads (email) where email is not null;
create unique index if not exists leads_phone_key on public.leads (phone) where phone is not null;

-- Un lead sin correo Y sin teléfono no sirve para nada: no hay a quién escribir.
alter table public.leads drop constraint if exists leads_contacto_check;
alter table public.leads add constraint leads_contacto_check
  check (email is not null or phone is not null);

comment on column public.leads.phone is 'E.164 (+52XXXXXXXXXX) cuando el lead llegó por teléfono';
