-- runluv® — qué secciones del home se publican
--
-- El panel ya tenía los interruptores, pero vivían en useState: se perdían al
-- recargar. Esto les da dónde persistir.
--
-- Es una tabla y no una columna jsonb en un `site_config` porque cada sección
-- necesita orden y etiqueta propios, y porque así agregar una sección nueva es
-- un insert y no una migración de estructura.

create table if not exists public.site_sections (
  id text primary key, -- coincide con el bloque que renderiza routes/index.tsx
  label text not null, -- lo que lee el admin en el panel
  visible boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.site_sections enable row level security;

-- Lectura pública: el home la consulta sin sesión, en el render del servidor.
drop policy if exists "site_sections: lectura pública" on public.site_sections;
create policy "site_sections: lectura pública"
  on public.site_sections for select
  using (true);

drop policy if exists "site_sections: escritura solo admin" on public.site_sections;
create policy "site_sections: escritura solo admin"
  on public.site_sections for all
  using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists site_sections_touch_updated_at on public.site_sections;
create trigger site_sections_touch_updated_at
  before update on public.site_sections
  for each row execute function public.touch_updated_at();

-- Las seis secciones que hoy arma routes/index.tsx, en orden de aparición.
insert into public.site_sections (id, label, visible, sort_order) values
  ('hero',     'Hero + contador',        true, 1),
  ('que-es',   '¿Qué es runluv?',        true, 2),
  ('desafios', 'Elige tu desafío',       true, 3),
  ('stats',    'Stats (franja lima)',    true, 4),
  ('eventos',  'Próximas carreras',      true, 5),
  ('pase',     'Pase de temporada',      true, 6)
on conflict (id) do nothing;
