import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { useEffect, useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import { getEvent, getEvents } from "@/lib/events";
import { seasonName } from "@/lib/season";
import { EventHero } from "@/components/sections/eventos/EventHero";
import { CountdownStrip } from "@/components/sections/CountdownStrip";
import { EventRegistrationSection } from "@/components/sections/eventos/EventRegistrationSection";
import { EventWelcomeSection } from "@/components/sections/eventos/EventWelcomeSection";
import { EventRulesSection } from "@/components/sections/eventos/EventRulesSection";
import { EventContentSections } from "@/components/sections/eventos/EventContentSections";
import { EventFaqSection } from "@/components/sections/eventos/EventFaqSection";
import { ACCENT, ACCENT_INK, EASE } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";

const TABS = [
  { id: "info", label: "Información" },
  { id: "registro", label: "Registro" },
  { id: "reglamento", label: "Reglamento" },
  { id: "venue", label: "Venue y horarios" },
  { id: "faq", label: "FAQ" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function EventDetailPage() {
  const navigate = useNavigate();
  const { event, events } = Route.useLoaderData();

  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<TabId>("info");

  // Hero / countdown "Registrarse" links use #registro — open that tab when they fire.
  useEffect(() => {
    const openRegistro = () => {
      if (window.location.hash === "#registro") {
        setTab("registro");
        document.getElementById("detalles")?.scrollIntoView({ behavior: "smooth" });
      }
    };
    openRegistro();
    window.addEventListener("hashchange", openRegistro);
    return () => window.removeEventListener("hashchange", openRegistro);
  }, []);

  if (!event) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-rl-dark text-white gap-6">
        <p
          className="px-6 text-center text-4xl font-normal sm:text-6xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Evento no encontrado
        </p>
        <PageLink
          to="/eventos"
          className="rl-label text-white/60 hover:text-white transition-colors"
        >
          ← Volver a eventos
        </PageLink>
      </div>
    );
  }

  const activePriceTier = event.prices?.find((p) => p.available);
  const readyToBuy = Boolean(selectedDivision && selectedCategory);
  const total = activePriceTier ? activePriceTier.price * quantity : 0;

  // Carry the selection into the simulated checkout flow.
  const handleCheckout = () => {
    if (!readyToBuy) {
      setTab("registro");
      document.getElementById("detalles")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    void navigate({
      to: "/checkout",
      search: {
        event: event.id,
        division: selectedDivision ?? "",
        category: selectedCategory ?? "",
        qty: quantity,
      },
    });
  };

  return (
    <div
      style={{ background: "var(--color-rl-surface-subtle)", minHeight: "100dvh" }}
      className="text-white"
    >
      <EventHero event={event} seasonLabel={seasonName(events)} />

      {/* Sin nombre ni fecha: los acaba de decir el hero. Aquí sólo cuenta el tiempo. */}
      <CountdownStrip event={event} registerHref="#registro" namesEvent={false} />

      {/* ── MAIN CONTENT ── */}
      <div id="detalles" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_340px] lg:gap-12">
          {/* LEFT COLUMN — tabbed to cut the scroll */}
          <div className="order-2 min-w-0 lg:order-1">
            {/* Tab bar — pegada bajo la navbar, que mide h-20 (80px). Antes decía
                top-16 y las pestañas se metían 16px debajo de la barra al hacer
                scroll: quedaban cortadas justo cuando más se usan. */}
            <div className="sticky top-20 z-20 -mx-4 mb-10 border-b border-white/10 bg-rl-dark/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6">
              {/* `overflow-x-auto` obliga al eje Y a `auto` (regla de CSS: si un eje
                  no es `visible`, el otro deja de serlo). El subrayado activo vivía
                  en `-bottom-px`, o sea 1px fuera de la caja, y eso bastaba para que
                  el navegador pintara una barra de scroll VERTICAL flotando junto a
                  las pestañas. El subrayado pasa a `bottom-0` y se ocultan las barras:
                  en móvil la pestaña cortada a la derecha ya comunica que hay más. */}
              <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {TABS.map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`relative shrink-0 px-4 py-4 rl-label transition-colors duration-150 ${
                        active ? "text-white" : "text-white/60 hover:text-white/80"
                      }`}
                    >
                      {t.label}
                      {active && (
                        <m.span
                          layoutId="tab-underline"
                          className="absolute inset-x-2 bottom-0 h-0.5"
                          style={{ background: ACCENT_INK }}
                          transition={{ type: "spring", stiffness: 500, damping: 32 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panels */}
            <AnimatePresence mode="wait">
              <m.div
                key={tab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="flex flex-col gap-16"
              >
                {tab === "info" && <EventWelcomeSection event={event} />}
                {tab === "registro" && (
                  <EventRegistrationSection
                    event={event}
                    selectedDivision={selectedDivision}
                    selectedCategory={selectedCategory}
                    quantity={quantity}
                    onSelectDivision={(div) => {
                      setSelectedDivision(div);
                      setSelectedCategory(null);
                    }}
                    onSelectCategory={setSelectedCategory}
                    onChangeQuantity={setQuantity}
                  />
                )}
                {tab === "reglamento" && <EventRulesSection />}
                {tab === "venue" && <EventContentSections event={event} />}
                {tab === "faq" && <EventFaqSection />}
              </m.div>
            </AnimatePresence>
          </div>

          {/* RIGHT SIDEBAR — sticky register CTA.
              En móvil sube ANTES de las pestañas. Como segundo hijo de la grilla
              caía al final de una página con cinco paneles: el precio y el botón
              de compra quedaban a varias pantallas de scroll, que es el peor sitio
              posible para lo único que la página tiene que lograr. */}
          <div className="order-1 lg:order-2 lg:relative">
            <div className="lg:sticky lg:top-28 flex flex-col gap-0 border border-white/15">
              {/* Price header */}
              <div
                className="px-6 py-6 border-b border-white/10"
                style={{ background: "var(--color-rl-surface-raised)" }}
              >
                <p className="rl-label text-white/60 mb-1">Precio actual</p>
                {activePriceTier ? (
                  <>
                    <p
                      className="text-4xl font-normal leading-none tabular-nums text-rl-accent-ink"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      ${activePriceTier.price.toLocaleString("es-MX")}
                      <span className="text-lg ml-1 text-white/60">{event.currency}</span>
                    </p>
                    <p className="mt-1 text-xs text-white/60">{activePriceTier.label}</p>
                  </>
                ) : (
                  <p className="text-2xl font-normal text-white/60">Consultar precio</p>
                )}
              </div>

              {/* Register button */}
              <div
                className="px-6 py-6 flex flex-col gap-4"
                style={{ background: "var(--color-rl-surface-subtle)" }}
              >
                {event.soldOut ? (
                  /* Antes: #555 con text-black/40 — literal fuera de tema y con contraste
                     ilegible. Ahora usa tokens bitemáticos. */
                  <div className="flex h-14 items-center justify-center border border-white/15 bg-white/[0.06] rl-label text-white/60">
                    Agotado
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleCheckout}
                    className="cursor-pointer flex items-center justify-center h-14 rl-label text-black transition-[transform,filter] duration-150 hover:brightness-95 active:scale-[0.96]"
                    style={{ background: ACCENT }}
                  >
                    {/* Sin rama de sesión: comprar de invitado es la ruta principal del
                        checkout ("No necesitas cuenta para inscribirte"), así que prometer
                        un inicio de sesión aquí contradecía la primera pantalla. */}
                    {!readyToBuy
                      ? "Elige división y categoría"
                      : `Comprar ${quantity} ${quantity === 1 ? "pase" : "pases"}`}
                  </button>
                )}

                {/* Los lugares restantes viven en el hero, junto al primer CTA.
                    En móvil esta tarjeta queda inmediatamente debajo, así que
                    repetirlo aquí era el mismo dato dos veces en una pantalla. */}

                {/* Selection summary */}
                {(selectedDivision || selectedCategory) && (
                  <m.div
                    // react-doctor-disable-next-line react-doctor/no-layout-property-animation -- FLIP-optimized mount reveal, not per-frame layout
                    initial={{ opacity: 0, height: 0 }}
                    // react-doctor-disable-next-line react-doctor/no-layout-property-animation -- FLIP-optimized mount reveal, not per-frame layout
                    animate={{ opacity: 1, height: "auto" }}
                    transition={{ ease: EASE, duration: 0.3 }}
                    className="border-t border-white/10 pt-4 flex flex-col gap-2"
                  >
                    {selectedDivision && (
                      <div className="flex justify-between text-xs">
                        <span className="text-white/60 uppercase tracking-wide">División</span>
                        <span className="font-bold text-white">{selectedDivision}</span>
                      </div>
                    )}
                    {selectedCategory && (
                      <div className="flex justify-between text-xs">
                        <span className="text-white/60 uppercase tracking-wide">Categoría</span>
                        <span className="font-bold text-white">{selectedCategory}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs">
                      <span className="text-white/60 uppercase tracking-wide">Pases</span>
                      <span className="font-bold text-white tabular-nums">{quantity}</span>
                    </div>
                    {readyToBuy && activePriceTier && (
                      <div className="flex justify-between border-t border-white/10 pt-2 text-xs">
                        <span className="text-white/60 uppercase tracking-wide">Total</span>
                        <span className="font-bold tabular-nums text-rl-accent-ink">
                          ${total.toLocaleString("es-MX")} {event.currency}
                        </span>
                      </div>
                    )}
                  </m.div>
                )}
              </div>

              {/* What's included */}
              <div
                className="px-6 py-6 border-t border-white/10 flex flex-col gap-3"
                style={{ background: "var(--color-rl-surface-raised)" }}
              >
                <p className="rl-label text-white/60 mb-1">Incluye</p>
                {[
                  "Finisher pack (medalla + camiseta)",
                  "Cronometraje oficial RunLuv",
                  "Ranking global de temporada",
                  "Acceso a app RunLuv",
                  "Certificado digital de finalización",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <div
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 flex items-center justify-center"
                      style={{ background: ACCENT }}
                      aria-hidden="true"
                    >
                      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <path
                          d="M1.5 4L3 5.5L6.5 2"
                          stroke="#000"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <span className="text-xs text-white/60">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/eventos/$eventId")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("eventos"),
  // Además de esta parada se trae el calendario completo: la etiqueta de temporada
  // necesita todas las fechas, no solo la de este evento. Van en paralelo para no sumar
  // latencia al SSR del detalle.
  loader: async ({ params }) => {
    const [event, events] = await Promise.all([getEvent(params.eventId), getEvents()]);
    return { event, events };
  },
  component: EventDetailPage,
});
