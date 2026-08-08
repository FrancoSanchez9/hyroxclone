-- runluv® — solicitudes de voluntariado y de afiliación de gimnasios
--
-- Los dos formularios abrían un `mailto:` con el cuerpo prellenado. Eso falla
-- callado de tres maneras: el visitante sin cliente de correo configurado no
-- llega a ningún lado, el que lo tiene puede cerrar la ventana sin enviar, y
-- aunque envíe, no queda registro consultable — solo un correo en una bandeja.
--
-- Mismo patrón de RLS que `contact_messages`: insert público, lectura y cambio
-- de estado solo admin.

-- ── Voluntarios ─────────────────────────────────────────────────────────────
create table if not exists public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  -- `on delete set null`: borrar un evento no debe borrar a quien se ofreció
  -- para él, ni bloquear el borrado. La solicitud sigue siendo un contacto útil.
  event_id text references public.events (id) on delete set null,
  experience text,
  status text not null default 'new'
    check (status in ('new', 'read', 'answered', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists volunteer_applications_created_at_idx
  on public.volunteer_applications (created_at desc);

alter table public.volunteer_applications enable row level security;

drop policy if exists "voluntarios: insert público" on public.volunteer_applications;
create policy "voluntarios: insert público"
  on public.volunteer_applications for insert
  with check (true);

drop policy if exists "voluntarios: lectura solo admin" on public.volunteer_applications;
create policy "voluntarios: lectura solo admin"
  on public.volunteer_applications for select
  using (public.is_admin());

drop policy if exists "voluntarios: update solo admin" on public.volunteer_applications;
create policy "voluntarios: update solo admin"
  on public.volunteer_applications for update
  using (public.is_admin())
  with check (public.is_admin());

-- ── Gimnasios / afiliaciones ────────────────────────────────────────────────
create table if not exists public.gym_applications (
  id uuid primary key default gen_random_uuid(),
  gym_name text not null,
  manager text not null,
  email text not null,
  phone text,
  city text not null,
  interest text not null, -- el nivel de plan que eligió en el formulario
  -- Texto y no int: el formulario acepta rangos ("50-100"), y forzar un número
  -- perdería la respuesta de quien no la sabe exacta.
  members text,
  message text,
  status text not null default 'new'
    check (status in ('new', 'read', 'answered', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists gym_applications_created_at_idx
  on public.gym_applications (created_at desc);

alter table public.gym_applications enable row level security;

drop policy if exists "gimnasios: insert público" on public.gym_applications;
create policy "gimnasios: insert público"
  on public.gym_applications for insert
  with check (true);

drop policy if exists "gimnasios: lectura solo admin" on public.gym_applications;
create policy "gimnasios: lectura solo admin"
  on public.gym_applications for select
  using (public.is_admin());

drop policy if exists "gimnasios: update solo admin" on public.gym_applications;
create policy "gimnasios: update solo admin"
  on public.gym_applications for update
  using (public.is_admin())
  with check (public.is_admin());

-- `leads` ya acepta 'newsletter' | 'quiz' | 'contacto'; los formularios nuevos
-- también aportan correos y conviene que caigan en el mismo lugar.
comment on column public.leads.source is
  'newsletter | quiz | contacto | voluntario | gimnasio';
