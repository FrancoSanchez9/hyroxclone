-- runluv® — lectura de usuarios y cifras del panel
--
-- `auth.users` no se puede consultar desde el navegador: PostgREST solo expone
-- el esquema `public`, y con razón — esa tabla guarda hashes de contraseña y
-- tokens de recuperación. La forma correcta de sacar de ahí lo poco que el panel
-- necesita es una función `security definer` que primero verifique el rol y
-- después devuelva **solo** las columnas elegidas.
--
-- Tres precauciones en cada función:
--   1. `security definer` corre con los permisos del dueño (postgres), así que la
--      primera línea del cuerpo comprueba is_admin() y aborta con 42501.
--   2. `set search_path = ''` obliga a calificar cada nombre; sin esto, alguien
--      con permiso de crear objetos podría anteponer una tabla suya.
--   3. `revoke ... from public` para que ni anon ni el rol público la vean
--      siquiera listada; solo un usuario autenticado puede intentarla.

-- ── Usuarios ────────────────────────────────────────────────────────────────
create or replace function public.admin_users()
returns table (
  id uuid,
  email text,
  name text,
  role text,
  created_at timestamptz,
  races bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede consultar usuarios'
      using errcode = '42501';
  end if;

  return query
    select
      u.id,
      u.email::text,
      -- Mismo criterio que displayName() en lib/auth.ts: metadata primero, y si
      -- no hay nada, la parte local del correo.
      coalesce(
        nullif(
          trim(coalesce(u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'full_name')),
          ''
        ),
        split_part(u.email::text, '@', 1)
      ) as name,
      coalesce(u.raw_app_meta_data ->> 'role', 'runner') as role,
      u.created_at,
      (
        select count(*)
        from public.orders o
        where o.user_id = u.id and o.status = 'paid'
      ) as races
    from auth.users u
    order by u.created_at desc
    limit 500; -- el panel no pagina todavía; a 500 filas conviene añadirlo
end;
$$;

revoke execute on function public.admin_users() from public;
grant execute on function public.admin_users() to authenticated;

-- ── Cifras del resumen ──────────────────────────────────────────────────────
-- Un solo viaje: cinco conteos que el panel muestra juntos.
create or replace function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result json;
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede consultar las métricas'
      using errcode = '42501';
  end if;

  select json_build_object(
    'events', (select count(*) from public.events where kind = 'race'),
    'users', (select count(*) from auth.users),
    -- Solo órdenes pagadas: una `pending` es una intención de compra, no una
    -- inscripción, y contarla infla el número que se usa para decidir cupos.
    'registrations', (select coalesce(sum(qty), 0) from public.orders where status = 'paid'),
    'revenue', (select coalesce(sum(total), 0) from public.orders where status = 'paid'),
    'leads', (select count(*) from public.leads)
  ) into result;

  return result;
end;
$$;

revoke execute on function public.admin_stats() from public;
grant execute on function public.admin_stats() to authenticated;
