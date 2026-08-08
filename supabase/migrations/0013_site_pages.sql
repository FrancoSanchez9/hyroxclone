-- runluv® — visibilidad a nivel de página completa, y bloques fuera del home
--
-- `site_sections` ya resolvía "qué bloques del home se pintan". Faltaban dos cosas:
--
-- 1) Bloques de las demás páginas. Eso es sólo más filas, con el id prefijado por
--    ruta ('la-carrera.formato') para que dos páginas puedan tener un bloque que se
--    llame igual sin chocar en la primary key.
--
-- 2) Apagar una página entera. Eso NO cabe en site_sections: una página necesita
--    `path` (qué URL deja de responder) y `can_hide` (la portada no se puede
--    apagar), campos que no significan nada en una fila de bloque y que habría que
--    dejar nullable y sin validar. Por eso va en tabla propia.

create table if not exists public.site_pages (
  id text primary key,          -- el que usa guardPage() en el beforeLoad de la ruta
  label text not null,          -- lo que lee el admin en el panel
  path text not null,           -- sólo informativo para el panel; la ruta es la que guarda
  visible boolean not null default true,
  -- Protección en la base y no en el código del panel: así sobrevive a un rediseño
  -- del panel. Sin esto el admin tendría un interruptor para 404-ear la portada.
  can_hide boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.site_pages enable row level security;

-- Lectura pública: el guard de cada ruta la consulta sin sesión, en el render del servidor.
drop policy if exists "site_pages: lectura pública" on public.site_pages;
create policy "site_pages: lectura pública"
  on public.site_pages for select
  using (true);

drop policy if exists "site_pages: escritura solo admin" on public.site_pages;
create policy "site_pages: escritura solo admin"
  on public.site_pages for all
  using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists site_pages_touch_updated_at on public.site_pages;
create trigger site_pages_touch_updated_at
  before update on public.site_pages
  for each row execute function public.touch_updated_at();

-- Las páginas públicas que sí tiene sentido apagar, en el orden del menú.
-- /privacidad, /terminos y /cookies quedan deliberadamente fuera: son avisos
-- legales exigibles y un clic distraído no debe poder tumbarlos.
insert into public.site_pages (id, label, path, visible, can_hide, sort_order) values
  ('home',         'Inicio',              '/',             true, false, 1),
  ('eventos',      'Eventos',             '/eventos',      true, true,  2),
  ('la-carrera',   'La Carrera',          '/la-carrera',   true, true,  3),
  ('campeonatos',  'Campeonatos',         '/campeonatos',  true, true,  4),
  ('preparacion',  'Preparación',         '/preparacion',  true, true,  5),
  ('tu-nivel',     'Tu Nivel',            '/tu-nivel',     true, true,  6),
  ('gimnasios',    'Gimnasios',           '/gimnasios',    true, true,  7),
  ('faq',          'FAQ',                 '/faq',          true, true,  8),
  ('ranking',      'Ranking',             '/ranking',      true, true,  9),
  ('athletes',     'Atletas',             '/athletes',     true, true,  10),
  ('elite-15',     'Elite 15',            '/elite-15',     true, true,  11),
  ('afiliaciones', 'Afiliaciones',        '/afiliaciones', true, true,  12),
  ('voluntario',   'Voluntariado',        '/voluntario',   true, true,  13),
  ('contacto',     'Contacto',            '/contacto',     true, true,  14)
on conflict (id) do nothing;

-- El default 'home' es lo que reetiqueta las seis filas que ya existen sin un
-- update que toque datos. `on delete restrict` y no cascade: borrar una página
-- no debe llevarse por delante la configuración de sus bloques.
alter table public.site_sections
  add column if not exists page_id text not null default 'home'
  references public.site_pages (id) on delete restrict;

create index if not exists site_sections_page_idx
  on public.site_sections (page_id, sort_order);

-- Los bloques de las demás páginas. sort_order es el orden real de aparición,
-- para que el panel los liste como se ven en pantalla.
insert into public.site_sections (id, label, visible, sort_order, page_id) values
  ('la-carrera.hero',             'Hero',                     true, 1, 'la-carrera'),
  ('la-carrera.formato',          'El formato',               true, 2, 'la-carrera'),
  ('la-carrera.divisiones',       'Divisiones y categorías',  true, 3, 'la-carrera'),
  ('la-carrera.reglas-modalidad', 'Reglas por modalidad',     true, 4, 'la-carrera'),
  ('la-carrera.reglas',           'Reglas generales',         true, 5, 'la-carrera'),
  ('la-carrera.cta',              'CTA final',                true, 6, 'la-carrera'),

  ('campeonatos.hero',      'Hero',                  true, 1, 'campeonatos'),
  ('campeonatos.clasifica', 'Cómo clasificar',       true, 2, 'campeonatos'),
  ('campeonatos.elite15',   'Elite 15',              true, 3, 'campeonatos'),
  ('campeonatos.teaser',    'Teaser del campeonato', true, 4, 'campeonatos'),
  ('campeonatos.mas-alla',  'Más allá de México',    true, 5, 'campeonatos'),
  ('campeonatos.cta',       'CTA final',             true, 6, 'campeonatos'),

  ('preparacion.hero',       'Hero',              true, 1, 'preparacion'),
  ('preparacion.pilares',    'Pilares',           true, 2, 'preparacion'),
  ('preparacion.timeline',   'Plan por semanas',  true, 3, 'preparacion'),
  ('preparacion.estaciones', 'Tips por estación', true, 4, 'preparacion'),
  ('preparacion.club',       'Training Club',     true, 5, 'preparacion'),

  ('gimnasios.hero',       'Hero',                     true, 1, 'gimnasios'),
  ('gimnasios.niveles',    'Niveles de certificación', true, 2, 'gimnasios'),
  ('gimnasios.directorio', 'Directorio de clubes',     true, 3, 'gimnasios'),

  ('athletes.hero',        'Hero',            true, 1, 'athletes'),
  ('athletes.atletas',     'Pro athletes',    true, 2, 'athletes'),
  ('athletes.records',     'World records',   true, 3, 'athletes'),
  ('athletes.cta-elite15', 'CTA Elite 15',    true, 4, 'athletes'),

  ('eventos.hero',       'Hero',                    true, 1, 'eventos'),
  ('eventos.calendario', 'Filtros + calendario',    true, 2, 'eventos'),
  ('eventos.categorias', 'Categorías disponibles',  true, 3, 'eventos'),

  ('tu-nivel.quiz', 'Quiz de nivel', true, 1, 'tu-nivel')
on conflict (id) do nothing;
