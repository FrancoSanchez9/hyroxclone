-- runluv® — inscritos por evento, para el panel
--
-- El admin necesita dos cosas distintas y conviene no mezclarlas:
--   1. Cuántos van por evento (un número en la tabla de eventos).
--   2. Quiénes son (la lista, al abrir un evento).
--
-- El conteo va por RPC en vez de traerse todas las órdenes y sumarlas en el
-- navegador: con 500 inscritos por sede eso serían miles de filas viajando solo
-- para pintar un número.
--
-- `orders` ya tiene RLS que deja leer al admin, así que la lista de quiénes no
-- necesita función: la consulta directa basta.

create or replace function public.admin_event_registrations()
returns table (
  event_id text,
  paid_orders bigint,
  paid_qty bigint,
  pending_orders bigint,
  revenue numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede consultar inscripciones'
      using errcode = '42501';
  end if;

  return query
    select
      o.event_id,
      -- Órdenes y boletos son números distintos: una orden de 4 boletos es una
      -- venta pero cuatro lugares del cupo.
      count(*) filter (where o.status = 'paid') as paid_orders,
      coalesce(sum(o.qty) filter (where o.status = 'paid'), 0) as paid_qty,
      count(*) filter (where o.status = 'pending') as pending_orders,
      coalesce(sum(o.total) filter (where o.status = 'paid'), 0) as revenue
    from public.orders o
    group by o.event_id;
end;
$$;

revoke execute on function public.admin_event_registrations() from public;
grant execute on function public.admin_event_registrations() to authenticated;
