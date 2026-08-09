-- runluv® — lo que falta para gestionar eventos desde /admin
--
-- El esquema de 0001 modela un evento, pero no el hecho de que un admin lo edite:
-- no distingue la carrera del pase de temporada, `updated_at` nunca cambia, nada
-- impide dos eventos destacados a la vez, y no hay dónde subir la imagen.

-- ── 1. kind — separa la carrera del pase de temporada ───────────────────────
-- El pase se modela como un evento más porque `orders.event_id` es FK a
-- events(id): sin fila, no se puede comprar. Pero no es una parada del
-- calendario, así que las listas públicas filtran por kind = 'race'.
alter table public.events
  add column if not exists kind text not null default 'race';

alter table public.events
  drop constraint if exists events_kind_check;
alter table public.events
  add constraint events_kind_check check (kind in ('race', 'season_pass'));

-- Un cupo negativo es un bug, no un estado. (0 = agotado, null = sin control.)
alter table public.events
  drop constraint if exists events_spots_left_check;
alter table public.events
  add constraint events_spots_left_check check (spots_left is null or spots_left >= 0);

-- ── 2. updated_at de verdad ─────────────────────────────────────────────────
-- La columna existía con default now(), pero sin trigger se quedaba con la fecha
-- de creación: el admin no tenía forma de saber qué tocó y cuándo.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists events_touch_updated_at on public.events;
create trigger events_touch_updated_at
  before update on public.events
  for each row execute function public.touch_updated_at();

-- ── 3. Un solo evento destacado ─────────────────────────────────────────────
-- UpcomingEventsSection hace `.find(e => e.featured)`: asume uno. Si hay dos, el
-- home muestra uno arbitrario según el orden que devuelva Postgres. El índice
-- parcial convierte esa suposición del front en una regla de la base.
create unique index if not exists events_one_featured_idx
  on public.events (featured)
  where featured;

-- Destacar es "quita el anterior y pon este": dos updates que deben ser
-- atómicos, o el índice de arriba rechaza el estado intermedio. security
-- invoker (el default): corre con los permisos de quien llama, así que el RLS
-- de events sigue siendo la barrera — un usuario normal no puede destacar nada.
create or replace function public.set_featured_event(p_id text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.events set featured = false where featured and id <> p_id;
  update public.events set featured = true where id = p_id;
end;
$$;

-- ── 4. Storage para las imágenes de evento ──────────────────────────────────
-- Bucket público: las fotos salen en el home y en /eventos, no hay nada que
-- proteger. Lo que sí se restringe es quién escribe.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-images',
  'event-images',
  true,
  5242880, -- 5 MB: una foto de hero optimizada pesa ~200 KB; esto ataja el .png de 40 MB
  array['image/webp', 'image/jpeg', 'image/png', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "event-images: lectura pública" on storage.objects;
create policy "event-images: lectura pública"
  on storage.objects for select
  using (bucket_id = 'event-images');

drop policy if exists "event-images: sube solo admin" on storage.objects;
create policy "event-images: sube solo admin"
  on storage.objects for insert
  with check (bucket_id = 'event-images' and public.is_admin());

drop policy if exists "event-images: reemplaza solo admin" on storage.objects;
create policy "event-images: reemplaza solo admin"
  on storage.objects for update
  using (bucket_id = 'event-images' and public.is_admin())
  with check (bucket_id = 'event-images' and public.is_admin());

drop policy if exists "event-images: borra solo admin" on storage.objects;
create policy "event-images: borra solo admin"
  on storage.objects for delete
  using (bucket_id = 'event-images' and public.is_admin());
