-- runluv® — ranking acumulado de temporada
--
-- El ranking de 0011 es por evento y división. Lo que sostiene el pase de
-- temporada y el "pasaporte 5 Circuitos" es otra pregunta: quién va mejor
-- sumando las cinco paradas. Tres decisiones no obvias, y el porqué de cada una:
--
-- 1. IDENTIDAD. `results` no tiene user_id y el dorsal cambia por sede, así que
--    lo único estable entre paradas es el nombre. Se normaliza (minúsculas, sin
--    acentos ni signos) y esa cadena es la clave. Riesgo asumido: dos personas
--    con el mismo nombre se fusionan en una sola fila, y quien aparece como
--    "Ana Torres" en una sede y "Ana Torres Ruiz" en otra se parte en dos. Por
--    eso existe el override `results.person_key`: el admin corrige el caso
--    puntual sin migrar datos ni tocar esta lógica.
--
-- 2. PUNTOS POR POSICIÓN, no suma de marcas. Cada modalidad se gana distinto
--    (menor tiempo en 5K/10K, más vueltas en La Última Vuelta, más distancia en
--    Cada Paso Cuenta): sumar marcas sería sumar unidades incompatibles. Además,
--    sumar tiempos exige haber corrido las cinco y castiga con un número enorme
--    a quien falta a una. La posición es lo único comparable entre modalidades y
--    entre sedes.
--
-- 3. MEJORES 4 DE 5 + bono por completar. Las sedes están repartidas por el
--    país; exigir las cinco convierte el ranking en una tabla de quién puede
--    viajar. Descartar la peor deja margen para una ausencia, y el bono —en vez
--    de la obligación— es lo que premia el pasaporte completo.

-- ── Normalización de nombres ────────────────────────────────────────────────
-- Inmutable porque la usan la vista y, si algún día hace falta, un índice de
-- expresión. El regexp corre antes del btrim: si se recortara primero, un
-- nombre que empieza con signo dejaría un espacio al frente.
create or replace function public.norm_name(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select btrim(
    regexp_replace(
      lower(translate(
        coalesce(p, ''),
        'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ',
        'aaaaaeeeeiiiiooooouuuuncAAAAAEEEEIIIIOOOOOUUUUNC'
      )),
      '[^a-z0-9]+', ' ', 'g'
    )
  )
$$;

comment on function public.norm_name(text) is
  'Baja a minúsculas, quita acentos y signos y colapsa espacios, para que "Ana María Torres" y "ana maria  torres" sean la misma persona.';

-- ── Clave de corredor ───────────────────────────────────────────────────────
-- En Doubles/Teams el competidor es el equipo, no la persona, así que la clave
-- es del equipo cuando hay team_name. El apellido va primero para que el orden
-- alfabético agrupe familias, y el prefijo evita que un equipo llamado igual que
-- una persona colisione con ella.
create or replace function public.runner_key(p_first text, p_last text, p_team text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when nullif(btrim(coalesce(p_team, '')), '') is not null
      then 'team:' || public.norm_name(p_team)
    else 'ind:' || public.norm_name(p_last) || '|' || public.norm_name(p_first)
  end
$$;

comment on function public.runner_key(text, text, text) is
  'Identidad determinista del competidor entre paradas, derivada del nombre. Puede fusionar homónimos: para eso está el override results.person_key.';

-- ── Temporada de una fecha ──────────────────────────────────────────────────
-- El calendario cruza el año (sep 2027 → feb 2028), así que agrupar por año
-- natural partiría la temporada en dos. Corte en julio: de julio en adelante la
-- fecha pertenece a la temporada que arranca ese año.
create or replace function public.season_of(p_date date)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when extract(month from p_date) >= 7
      then extract(year from p_date)::int::text || '-' || (extract(year from p_date)::int + 1)::text
    else (extract(year from p_date)::int - 1)::text || '-' || extract(year from p_date)::int::text
  end
$$;

comment on function public.season_of(date) is
  'Temporada "YYYY-YYYY+1" con corte en julio, porque el calendario cruza el fin de año.';

-- ── Curva de puntos ─────────────────────────────────────────────────────────
-- Lineal y explicable en una frase al corredor ("ganar son 100 puntos, cada
-- lugar vale uno menos"), a diferencia de la tabla arbitraria de F1. El piso de
-- 5 evita que la parada más concurrida valga menos que una chica solo por tener
-- más gente delante. El DNF vale 1 porque tomar la salida es parte del
-- pasaporte, pero no puede empatar a quien sí terminó último.
create or replace function public.season_points(p_rank int, p_status text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case p_status
    when 'finished' then case when p_rank is null then 5 else greatest(101 - p_rank, 5) end
    when 'dnf' then 1
    else 0
  end
$$;

comment on function public.season_points(int, text) is
  'Puntos de una parada según posición y estado. Espejo de seasonPoints() en apps/website/src/lib/results.ts: si cambia una, cambia la otra.';

-- ── Overrides manuales ──────────────────────────────────────────────────────
-- Ambas columnas son nullable y sin default: no tocan ninguna fila existente y
-- solo entran en juego cuando alguien decide corregir a mano.
alter table public.results
  add column if not exists person_key text;

comment on column public.results.person_key is
  'Override manual de identidad: se llena solo para separar homónimos o fusionar a alguien inscrito con el nombre escrito distinto. Vacío = se usa runner_key().';

alter table public.events
  add column if not exists season text;

comment on column public.events.season is
  'Override manual de temporada. Vacío = se deriva con season_of(date). Existe por si el calendario deja de cumplir la regla del corte en julio.';

-- Índice parcial: el override es la excepción, no la regla, así que indexar las
-- filas nulas sería pagar por nada.
create index if not exists results_person_key_idx
  on public.results (person_key)
  where person_key is not null;

-- ── Puntos por corredor y parada ────────────────────────────────────────────
-- `kind = 'race'` para que el pase de temporada (que también es una fila de
-- events) nunca entre al acumulado. security_invoker para que la vista herede
-- las policies de results y events en vez de saltárselas.
create or replace view public.season_event_points
with (security_invoker = true) as
select
  coalesce(
    nullif(btrim(r.person_key), ''),
    public.runner_key(r.first_name, r.last_name, r.team_name)
  ) as person_key,
  coalesce(e.season, public.season_of(e.date)) as season,
  r.event_id,
  e.name as event_name,
  e.date as event_date,
  r.division,
  r.category,
  r.gender,
  r.club,
  r.nationality,
  coalesce(
    nullif(btrim(r.team_name), ''),
    nullif(btrim(concat_ws(' ', r.first_name, r.last_name)), ''),
    '—'
  ) as name,
  r.rank,
  r.status,
  public.season_points(r.rank, r.status) as points
from public.results r
join public.events e on e.id = r.event_id
where e.kind = 'race';

comment on view public.season_event_points is
  'Una fila por resultado con su clave de corredor, su temporada y sus puntos. Es la materia prima de season_standings().';

-- ── Acumulado de temporada ──────────────────────────────────────────────────
-- security invoker y sin guarda is_admin(): los resultados son públicos y las
-- policies de select de results/events ya son la barrera. Un security definer
-- aquí sería un privilegio que nadie necesita.
--
-- Agrega a través de todas las modalidades: como los puntos son posiciones, son
-- comparables aunque alguien corra 5K en Puebla y La Última Vuelta en León —ese
-- cruce es justo lo que hace interesante el acumulado—. Quien quiera la lectura
-- pura pasa p_division.
create or replace function public.season_standings(
  p_season text default null,
  p_division text default null,
  p_gender text default null,
  p_best_of int default 4
)
returns table (
  person_key text,
  name text,
  club text,
  gender text,
  category text,
  season text,
  events_run int,
  counted_events int,
  base_points int,
  bonus int,
  total_points int,
  best_rank int,
  podiums int,
  event_ids text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  with target as (
    -- Sin temporada explícita se toma la del evento más reciente del calendario,
    -- no la de hoy: en pretemporada "hoy" no cae en ninguna.
    select coalesce(
      nullif(btrim(coalesce(p_season, '')), ''),
      (
        select coalesce(e.season, public.season_of(e.date))
        from public.events e
        where e.kind = 'race'
        order by e.date desc
        limit 1
      )
    ) as season
  ),
  cutoff as (
    -- Mínimo 1: un p_best_of de 0 o negativo dejaría a todos en cero puntos.
    select greatest(coalesce(p_best_of, 4), 1) as n
  ),
  stops as (
    -- Cuántas paradas tiene la temporada según el calendario. Si el admin da de
    -- alta una sede futura, nadie alcanza el bono hasta correrla: es correcto,
    -- y la UI lo explica para que no se lea como un bug.
    select count(*)::int as n
    from public.events e, target t
    where e.kind = 'race'
      and coalesce(e.season, public.season_of(e.date)) = t.season
  ),
  picked as (
    select v.*
    from public.season_event_points v, target t
    where v.season = t.season
      and (p_division is null or v.division = p_division)
      and (p_gender is null or v.gender = p_gender)
  ),
  ranked as (
    select
      p.*,
      row_number() over (
        partition by p.person_key
        order by p.points desc, p.event_date asc
      ) as rn
    from picked p
  ),
  agg as (
    select
      r.person_key as k,
      -- Nombre, club y demás se toman de la parada más reciente: si alguien
      -- cambió de club a media temporada, la tabla muestra el actual.
      (array_agg(r.name order by r.event_date desc))[1] as k_name,
      (array_agg(r.club order by r.event_date desc))[1] as k_club,
      (array_agg(r.gender order by r.event_date desc))[1] as k_gender,
      (array_agg(r.category order by r.event_date desc))[1] as k_category,
      max(r.season) as k_season,
      count(distinct r.event_id)::int as k_events_run,
      count(*) filter (where r.rn <= (select n from cutoff))::int as k_counted,
      coalesce(sum(r.points) filter (where r.rn <= (select n from cutoff)), 0)::int as k_base,
      -- El bono se paga por haber tomado la salida en todas las paradas
      -- (cualquier estado distinto de 'dns'), no por haber ganado.
      case
        when (select n from stops) > 0
         and count(distinct r.event_id) filter (where r.status <> 'dns') >= (select n from stops)
        then 25
        else 0
      end as k_bonus,
      min(r.rank) filter (where r.rank is not null)::int as k_best_rank,
      count(*) filter (where r.rank is not null and r.rank <= 3)::int as k_podiums,
      array_agg(distinct r.event_id) as k_event_ids
    from ranked r
    group by r.person_key
  )
  select
    a.k,
    a.k_name,
    a.k_club,
    a.k_gender,
    a.k_category,
    a.k_season,
    a.k_events_run,
    a.k_counted,
    a.k_base,
    a.k_bonus,
    (a.k_base + a.k_bonus)::int,
    a.k_best_rank,
    a.k_podiums,
    a.k_event_ids
  from agg a
  order by (a.k_base + a.k_bonus) desc, a.k_best_rank asc nulls last, a.k_name asc
$$;

comment on function public.season_standings(text, text, text, int) is
  'Acumulado de temporada: mejores p_best_of paradas por corredor más bono de pasaporte completo. Ordenado, listo para pintar.';

-- Lectura pública: el acumulado es contenido de la página de ranking.
grant execute on function public.season_standings(text, text, text, int) to anon, authenticated;
