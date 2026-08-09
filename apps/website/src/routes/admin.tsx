import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  PanelsTopLeft,
  Inbox,
  Trophy,
  FileText,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { getSession, logout, useSession } from "@/lib/auth";
import { maskPhone } from "@/lib/phone";
import type { RunluvEvent } from "@/data/events";
import { listEventsForAdmin } from "@/lib/events";
import { adminStats, type AdminStats } from "@/lib/admin";
import { countNew } from "@/lib/forms";
import { EventsPanel } from "@/components/sections/admin/EventsPanel";
import { ResultsPanel } from "@/components/sections/admin/ResultsPanel";
import { ContentPanel } from "@/components/sections/admin/ContentPanel";
import { InboxPanel } from "@/components/sections/admin/InboxPanel";
import { SectionsPanel } from "@/components/sections/admin/SectionsPanel";
import { UsersPanel } from "@/components/sections/admin/UsersPanel";
import { cn } from "@/lib/utils";
import { ACCENT_INK, EASE } from "@/lib/theme";

// Todo el panel lee de Supabase: eventos y secciones desde sus tablas, usuarios
// y métricas desde las RPC `admin_users()` / `admin_stats()`, que verifican el
// rol antes de tocar `auth.users`.

const TABS = [
  { id: "resumen", label: "Resumen", Icon: LayoutDashboard },
  { id: "eventos", label: "Eventos", Icon: CalendarDays },
  { id: "resultados", label: "Resultados", Icon: Trophy },
  { id: "solicitudes", label: "Solicitudes", Icon: Inbox },
  { id: "usuarios", label: "Usuarios", Icon: Users },
  { id: "contenido", label: "Contenido", Icon: FileText },
  { id: "secciones", label: "Secciones", Icon: PanelsTopLeft },
] as const;
type TabId = (typeof TABS)[number]["id"];

// Los ingresos se abrevian sólo a partir del millón: por debajo, ver la cifra
// exacta importa más que la estética.
function money(mxn: number) {
  if (mxn >= 1_000_000) return `$${(mxn / 1_000_000).toFixed(1)}M`;
  return `$${mxn.toLocaleString("es-MX", { maximumFractionDigits: 0 })}`;
}

function statCards(data: AdminStats | null) {
  const n = (v: number) => (data === null ? "—" : v.toLocaleString("es-MX"));
  return [
    { value: n(data?.events ?? 0), label: "Eventos activos" },
    { value: n(data?.users ?? 0), label: "Usuarios" },
    { value: n(data?.registrations ?? 0), label: "Inscripciones" },
    { value: data === null ? "—" : money(data.revenue), label: "Ingresos MXN" },
    { value: n(data?.leads ?? 0), label: "Leads captados" },
  ];
}

function AdminPage() {
  const navigate = useNavigate();
  const { session } = useSession();
  const [tab, setTab] = useState<TabId>("resumen");
  const [events, setEvents] = useState<RunluvEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Navegación por flechas del patrón APG: la lista de pestañas es UNA parada de
  // tabulación (roving tabindex) y dentro se recorre con las flechas, en vez de
  // obligar a pasar por siete botones para llegar al panel.
  const onTabKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    let next: number | null = null;

    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;

    event.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  const loadEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError(null);
    try {
      setEvents(await listEventsForAdmin());
    } catch (e) {
      setEventsError(e instanceof Error ? e.message : "No se pudieron cargar los eventos.");
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    setStatsError(null);
    try {
      setStats(await adminStats());
    } catch (e) {
      setStatsError(e instanceof Error ? e.message : "No se pudieron cargar las métricas.");
    }
  }, []);

  // Cuántas solicitudes siguen sin abrir: es el número que decide si hay que
  // entrar al panel hoy, así que va en la pestaña y no escondido dentro.
  const loadPending = useCallback(async () => {
    try {
      const counts = await countNew();
      setPending(Object.values(counts).reduce((a: number, b: number) => a + b, 0));
    } catch {
      setPending(0); // sin permisos o sin red: el badge simplemente no aparece
    }
  }, []);

  useEffect(() => {
    void loadEvents();
    void loadStats();
    void loadPending();
  }, [loadEvents, loadStats, loadPending]);

  const handleLogout = async () => {
    await logout();
    void navigate({ to: "/auth/login" });
  };

  return (
    <div
      className="min-h-dvh px-6 pb-24 pt-32 md:pt-36"
      style={{
        background:
          "linear-gradient(180deg, var(--color-rl-surface-subtle) 0%, var(--color-rl-surface-subtle) 70%, var(--color-rl-surface-overlay) 100%)",
      }}
    >
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.3em]"
              style={{ color: ACCENT_INK }}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Administración
            </p>
            <h1
              className="text-[clamp(2.2rem,6vw,4rem)] leading-[0.9] tracking-tight text-white uppercase"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Panel <span style={{ color: ACCENT_INK }}>runluv®</span>
            </h1>
            {/* Un admin puede haber entrado por teléfono: sin respaldo, aquí no se
                veía con qué identidad se está administrando el sitio. */}
            <p className="mt-2 text-xs text-white/60">
              {session?.email ?? maskPhone(session?.phone)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 transition-[border-color,color] duration-150 hover:border-white/50 hover:text-white active:scale-[0.96]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Salir
          </button>
        </div>

        {/* Pestañas — patrón APG completo: tablist / tab / tabpanel, selección
            expuesta con aria-selected (no sólo con color) y roving tabindex. */}
        <div
          role="tablist"
          aria-label="Secciones del panel de administración"
          className="mt-8 flex flex-wrap gap-2 border-b border-white/10 pb-4"
        >
          {TABS.map(({ id, label, Icon }, index) => {
            const selected = tab === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`admin-tab-${id}`}
                aria-selected={selected}
                aria-controls={`admin-panel-${id}`}
                tabIndex={selected ? 0 : -1}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                onClick={() => setTab(id)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 border px-4 text-xs font-bold uppercase tracking-widest transition-[background-color,border-color,color] duration-150 active:scale-[0.96]",
                  selected
                    ? "border-rl-accent-ink bg-rl-accent text-black"
                    : "border-white/15 text-white/60 hover:border-white/40 hover:text-white",
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
                {id === "solicitudes" && pending > 0 && (
                  <span
                    className={cn(
                      "ml-0.5 min-w-5 px-1.5 py-0.5 text-xs font-bold tabular-nums",
                      // Sobre la pestaña activa (relleno lima) el contraste sale
                      // del lienzo + tinta lima, que sí se invierten en tema claro.
                      selected
                        ? "bg-rl-surface-canvas text-rl-accent-ink"
                        : "bg-rl-accent text-black",
                    )}
                  >
                    {pending}
                    {/* El número solo no dice nada fuera de la pantalla. */}
                    <span className="sr-only">
                      {pending === 1 ? " solicitud sin abrir" : " solicitudes sin abrir"}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Panels */}
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={tab}
            role="tabpanel"
            id={`admin-panel-${tab}`}
            aria-labelledby={`admin-tab-${tab}`}
            // El panel es enfocable para que, tras cambiar de pestaña, el
            // teclado siga en el contenido recién intercambiado.
            tabIndex={0}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="pt-8 outline-none"
          >
            {tab === "resumen" && (
              <>
                {statsError && (
                  <p
                    role="alert"
                    className="mb-4 border border-rl-danger/40 bg-rl-danger/10 p-4 text-sm text-rl-danger"
                  >
                    {statsError}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                  {statCards(statsError ? null : stats).map((s) => (
                    <div key={s.label} className="border border-white/10 bg-white/[0.03] p-6">
                      <p
                        className="tabular-nums text-4xl leading-none sm:text-5xl"
                        style={{ fontFamily: "'Bebas Neue', sans-serif", color: ACCENT_INK }}
                      >
                        {s.value}
                      </p>
                      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-white/60">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-white/60">
                  Inscripciones e ingresos cuentan solo órdenes pagadas; se llenarán cuando el
                  checkout cobre de verdad (Fase 4).
                </p>
              </>
            )}

            {tab === "eventos" && (
              <EventsPanel
                events={events}
                loading={eventsLoading}
                error={eventsError}
                onRefresh={() => void loadEvents()}
              />
            )}

            {tab === "resultados" && <ResultsPanel events={events} />}

            {tab === "solicitudes" && <InboxPanel onCountsChanged={() => void loadPending()} />}

            {tab === "usuarios" && <UsersPanel />}

            {tab === "contenido" && <ContentPanel />}

            {tab === "secciones" && <SectionsPanel />}
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/admin")({
  // Mock auth lives in localStorage, invisible to the server. Render client-only
  // so `beforeLoad` runs where the session exists — otherwise SSR redirects even
  // logged-in admins before the client can hydrate.
  ssr: false,
  beforeLoad: async () => {
    const session = await getSession();
    if (!session) throw redirect({ to: "/auth/login" });
    if (session.role !== "admin") throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [{ title: "Administración | runluv®" }],
  }),
  component: AdminPage,
});
