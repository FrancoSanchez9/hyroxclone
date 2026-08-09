import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useLoaderData } from "@tanstack/react-router";
import { ChevronDown, LogIn, Menu, User, X } from "lucide-react";
import { navItems, topRightLinks } from "@/data/navigation";
import { useSession } from "@/lib/auth";
import { isPageVisible } from "@/lib/site-pages";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import logoSrc from "@/assets/logo-mark.webp";

/**
 * La barra exponía once destinos para un sitio con una sola conversión. Estos
 * tres son el camino a esa conversión (qué carreras hay, en qué consisten, cómo
 * llegar listo); el resto se agrupa bajo "Explora" sin perder alcance.
 */
const PRIMARY_PAGE_IDS = ["eventos", "la-carrera", "preparacion"];
/** El CTA de inscripción se identifica por pageId, no por posición. */
const CTA_PAGE_ID = "eventos";
/**
 * El test es la puerta de entrada para quien todavía no sabe a qué carrera
 * entrar, o sea la mayoría de las visitas nuevas — pero enterrado en "Explora"
 * costaba dos clics y no tenía peso de acción. Sube al cluster derecho como
 * hermano fantasma del CTA: misma familia, sin relleno, para que se vea sin
 * disputarle la conversión a Inscripciones.
 *
 * Sólo desde `lg`. En `md` la barra ya va justa con logo + tres primarios +
 * Explora + CTA + tema, y un segundo botón la desborda; por debajo de ese
 * ancho el enlace sigue viviendo en el desplegable.
 */
const QUIZ_PAGE_ID = "tu-nivel";

export function Navbar() {
  // La sesión arranca en null tanto en SSR como en el primer render del cliente, así
  // que pintar "Iniciar sesión" y cambiar a "Mi panel" cuando resuelve no produce
  // mismatch al hidratar. Mientras carga se muestra la opción de entrar, que es la
  // correcta para quien todavía no tiene cuenta — la mayoría de las visitas.
  const { session } = useSession();
  const cuenta = session
    ? { href: "/dashboard", label: "Mi panel", Icon: User }
    : { href: "/auth/login", label: "Iniciar sesión", Icon: LogIn };

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const exploreRef = useRef<HTMLDivElement>(null);
  const { pathname: currentPath } = useLocation();

  // La visibilidad se lee del loader del root porque la Navbar vive fuera de toda
  // ruta. Enlazar a una página apagada dejaría un enlace del menú que devuelve 404.
  const { pages } = useLoaderData({ from: "__root__" });
  const showPage = (pageId?: string) => !pageId || isPageVisible(pages, pageId);

  const visibleNavItems = navItems.filter((item) => showPage(item.pageId));
  const visibleTopRightLinks = topRightLinks.filter((link) => showPage(link.pageId));

  const primaryNavItems = visibleNavItems.filter(
    (item) => item.pageId && PRIMARY_PAGE_IDS.includes(item.pageId),
  );
  // Secundarios = todo lo que no es primario ni el CTA, en un solo menú. Se
  // deduplica por href porque "Tu Nivel" del menú y "Tu reto" del cluster
  // derecho son la misma página con dos nombres.
  const secondaryNavItems = [
    ...visibleNavItems.filter((item) => !item.pageId || !PRIMARY_PAGE_IDS.includes(item.pageId)),
    ...visibleTopRightLinks.filter((link) => link.pageId !== CTA_PAGE_ID),
  ].filter(
    (item, i, all) => all.findIndex((other) => (other.href ?? "/") === (item.href ?? "/")) === i,
  );
  const ctaLink = visibleTopRightLinks.find((link) => link.pageId === CTA_PAGE_ID);
  const quizLink = visibleTopRightLinks.find((link) => link.pageId === QUIZ_PAGE_ID);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // El menú "Explora" se cierra al navegar, con Escape y al salir el foco o el
  // puntero del grupo: un panel que sobrevive al cambio de ruta se siente roto.
  useEffect(() => setExploreOpen(false), [currentPath]);

  useEffect(() => {
    if (!exploreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setExploreOpen(false);
      exploreRef.current?.querySelector("button")?.focus();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!exploreRef.current?.contains(e.target as Node)) setExploreOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [exploreOpen]);

  // Action buttons hide only at the very top of the home hero; visible everywhere else.
  const hideActions = currentPath === "/" && !scrolled;

  const isCurrent = (href?: string) =>
    !!href && (currentPath === href || currentPath.startsWith(href + "/"));

  // On the home page, clicking the logo while scrolled returns to top instead of
  // reloading the route.
  const handleLogoClick = (e: React.MouseEvent) => {
    if (currentPath === "/" && window.scrollY > 0) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const openMobileMenu = () => {
    const dialog = mobileDialogRef.current;
    if (!dialog?.open) dialog?.showModal();
    setMobileOpen(true);
  };

  const closeMobileMenu = () => {
    const dialog = mobileDialogRef.current;
    if (!dialog?.open || dialog.dataset.closing === "true") return;
    dialog.dataset.closing = "true";
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160;
    window.setTimeout(() => dialog.close(), delay);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="rl-scroll-progress fixed top-0 right-0 left-0 z-60 h-[3px] origin-left bg-rl-accent"
      />
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-40 transition-[background-color,box-shadow,border-color] duration-150",
          scrolled && "shadow-lg shadow-rl-black/60",
        )}
        style={
          scrolled
            ? {
                backdropFilter: "blur(20px) saturate(150%)",
                WebkitBackdropFilter: "blur(20px) saturate(150%)",
                backgroundColor:
                  "color-mix(in srgb, var(--color-rl-surface-canvas) 62%, transparent)",
              }
            : undefined
        }
      >
        {/* Main nav */}
        <nav
          className="flex items-center justify-between px-6 md:px-10 h-20"
          style={{
            backgroundColor: scrolled ? "transparent" : "var(--color-rl-surface-canvas)",
            borderBottom: "1px solid var(--color-rl-border-subtle)",
          }}
        >
          <Link to="/" onClick={handleLogoClick} className="flex items-center shrink-0">
            <img
              src={logoSrc}
              alt="RunLuv"
              width={413}
              height={119}
              className="rl-logo h-10 w-auto brightness-[1.1]"
              loading="eager"
            />
          </Link>

          <div className="hidden md:flex items-center gap-0.5">
            {primaryNavItems.map((item) => (
              <Link
                key={item.label}
                to={item.href ?? "/"}
                aria-current={isCurrent(item.href) ? "page" : undefined}
                className={cn(
                  "relative px-3 py-2 text-sm transition-colors duration-150 uppercase tracking-wide font-semibold focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2",
                  isCurrent(item.href)
                    ? "text-white after:absolute after:bottom-0 after:left-3 after:right-3 after:h-px after:bg-white"
                    : "text-white/60 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            ))}

            {secondaryNavItems.length > 0 && (
              <div ref={exploreRef} className="relative">
                <button
                  type="button"
                  aria-expanded={exploreOpen}
                  aria-controls="nav-explore-menu"
                  onClick={() => setExploreOpen((open) => !open)}
                  className={cn(
                    "relative inline-flex min-h-11 items-center gap-1.5 px-3 py-2 text-sm uppercase tracking-wide font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2",
                    exploreOpen || secondaryNavItems.some((item) => isCurrent(item.href))
                      ? "text-white"
                      : "text-white/60 hover:text-white",
                  )}
                >
                  Explora
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={cn(
                      "transition-transform duration-150 ease-out-strong",
                      exploreOpen && "rotate-180",
                    )}
                  />
                </button>

                {exploreOpen && (
                  <div
                    id="nav-explore-menu"
                    className="absolute left-0 top-full z-50 mt-2 flex w-56 flex-col border border-rl-border-subtle bg-rl-surface-overlay py-1 shadow-lg"
                  >
                    {secondaryNavItems.map((item) => (
                      <Link
                        key={item.href ?? item.label}
                        to={item.href ?? "/"}
                        aria-current={isCurrent(item.href) ? "page" : undefined}
                        onClick={() => setExploreOpen(false)}
                        className={cn(
                          "px-4 py-2.5 text-sm font-semibold uppercase tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white",
                          isCurrent(item.href)
                            ? "text-rl-accent-ink"
                            : "text-white/70 hover:bg-white/5 hover:text-white",
                          // Desde `lg` el test ya es un botón de la barra: dejarlo
                          // también aquí sería el mismo destino dos veces a la vista.
                          quizLink && item.pageId === QUIZ_PAGE_ID && "lg:hidden",
                        )}
                      >
                        {item.label}
                      </Link>
                    ))}

                    {/* Separado del resto: no es un destino de contenido, es la
                        puerta a la cuenta. Antes no existía en ninguna parte de la
                        barra, así que quien se registraba no tenía forma de llegar
                        a su panel desde la navegación. */}
                    <Link
                      to={cuenta.href}
                      onClick={() => setExploreOpen(false)}
                      className="mt-1 flex items-center gap-2 border-t border-rl-border-subtle px-4 py-2.5 text-sm font-semibold uppercase tracking-wide text-white/70 transition-colors duration-150 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
                    >
                      <cuenta.Icon size={14} aria-hidden="true" />
                      {cuenta.label}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right cluster: acciones + toggle de tema + menú móvil */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Dos acciones y una sola jerarquía: el test es la entrada para quien
                no sabe qué correr, la inscripción es la conversión. Se distinguen
                por relleno, no por tamaño ni por color distinto. Ambas se ocultan
                juntas en lo alto del hero, donde ya están las dos a tamaño real. */}
            {(quizLink || ctaLink) && (
              <div
                className={cn(
                  "hidden items-center gap-2 transition-[opacity,transform] duration-150 ease-out-strong md:flex",
                  hideActions
                    ? "pointer-events-none -translate-y-2 opacity-0"
                    : "translate-y-0 opacity-100",
                )}
                inert={hideActions}
              >
                {quizLink && (
                  <Button
                    as={Link}
                    to={quizLink.href}
                    variant="accent-outline"
                    size="md"
                    className="hidden text-xs lg:inline-flex"
                  >
                    {quizLink.label}
                  </Button>
                )}
                {ctaLink && (
                  <Button
                    as={Link}
                    to={ctaLink.href}
                    variant="accent"
                    size="md"
                    className="text-xs"
                  >
                    {ctaLink.label}
                  </Button>
                )}
              </div>
            )}

            <ThemeToggle />
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center text-white/70 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96] md:hidden"
              aria-label="Abrir menú"
              aria-controls="mobile-navigation"
              aria-expanded={mobileOpen}
              onClick={openMobileMenu}
            >
              <Menu size={22} />
            </button>
          </div>

          {
            // react-doctor-disable-next-line react-doctor/no-noninteractive-element-interactions -- native <dialog> backdrop-click convenience; Escape (onCancel) + focus trap already cover keyboard/AT users
            <dialog
              ref={mobileDialogRef}
              id="mobile-navigation"
              aria-labelledby="mobile-navigation-title"
              className="mobile-nav-dialog fixed inset-x-0 top-auto bottom-0 m-0 flex max-h-[90dvh] w-full max-w-none flex-col rounded-t-2xl border border-white/10 bg-rl-surface-subtle p-0 text-white outline-none md:hidden"
              onClose={() => {
                delete mobileDialogRef.current?.dataset.closing;
                setMobileOpen(false);
              }}
              onCancel={(event) => {
                event.preventDefault();
                closeMobileMenu();
              }}
              // react-doctor-disable-next-line react-doctor/no-noninteractive-element-interactions -- native <dialog> backdrop-click convenience; Escape (onCancel) + focus trap already cover keyboard/AT users
              onClick={(event) => {
                if (event.target === event.currentTarget) closeMobileMenu();
              }}
            >
              <div className="flex justify-center pt-3 pb-1">
                <div className="h-1 w-10 rounded-full bg-white/20" />
              </div>

              <div className="flex items-center justify-between px-6 py-3 border-b border-white/10">
                <h2 id="mobile-navigation-title" className="sr-only">
                  Navegación principal
                </h2>
                <img
                  src={logoSrc}
                  alt="RunLuv"
                  width={413}
                  height={119}
                  className="rl-logo h-8 w-auto brightness-[1.1]"
                  loading="lazy"
                />
                <button
                  type="button"
                  // eslint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus
                  className="flex h-10 w-10 items-center justify-center text-white/60 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96]"
                  aria-label="Cerrar menú"
                  onClick={closeMobileMenu}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 pb-safe">
                {visibleNavItems.map((item) => (
                  <Link
                    key={item.label}
                    to={item.href ?? "/"}
                    onClick={closeMobileMenu}
                    className="block min-h-14 border-b border-white/10 px-6 py-4 text-base font-semibold uppercase tracking-wide text-white/70 transition-colors duration-150 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}

                <Link
                  to={cuenta.href}
                  onClick={closeMobileMenu}
                  className="flex min-h-14 items-center gap-2.5 border-b border-white/10 px-6 py-4 text-base font-semibold uppercase tracking-wide text-white/70 transition-colors duration-150 hover:text-white"
                >
                  <cuenta.Icon size={18} aria-hidden="true" />
                  {cuenta.label}
                </Link>

                <div className="px-6 pt-6 pb-8 flex flex-col gap-3">
                  {visibleTopRightLinks.map((link) => (
                    <Button
                      key={link.label}
                      as={Link}
                      to={link.href}
                      onClick={closeMobileMenu}
                      size="lg"
                      // El botón sólido es "Inscripciones"; se identifica por su
                      // pageId y no por su posición, que cambia al filtrar.
                      variant={link.pageId === CTA_PAGE_ID ? "accent" : "accent-outline"}
                      className="w-full text-sm"
                    >
                      {link.label}
                    </Button>
                  ))}
                </div>
              </div>
            </dialog>
          }
        </nav>
      </header>
    </>
  );
}
