import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useLoaderData } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { navItems, topRightLinks } from "@/data/navigation";
import { isPageVisible } from "@/lib/site-pages";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import logoSrc from "@/assets/logo-mark.webp";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const { pathname: currentPath } = useLocation();

  // La visibilidad se lee del loader del root porque la Navbar vive fuera de toda
  // ruta. Enlazar a una página apagada dejaría un enlace del menú que devuelve 404.
  const { pages } = useLoaderData({ from: "__root__" });
  const showPage = (pageId?: string) => !pageId || isPageVisible(pages, pageId);

  const visibleNavItems = navItems.filter((item) => showPage(item.pageId));
  const visibleTopRightLinks = topRightLinks.filter((link) => showPage(link.pageId));

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Action buttons hide only at the very top of the home hero; visible everywhere else.
  const hideActions = currentPath === "/" && !scrolled;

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
          "fixed top-0 left-0 right-0 z-40 transition-[background-color,box-shadow,border-color] duration-200",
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
            {visibleNavItems.map((item) => {
              const isActive = item.href
                ? currentPath === item.href || currentPath.startsWith(item.href + "/")
                : false;
              return (
                <Link
                  key={item.label}
                  to={item.href ?? "/"}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative px-3 py-2 text-sm transition-colors duration-150 uppercase tracking-wide font-semibold focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2",
                    isActive
                      ? "text-white after:absolute after:bottom-0 after:left-3 after:right-3 after:h-px after:bg-white"
                      : "text-white/60 hover:text-white",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Right cluster: acciones + toggle de tema + menú móvil */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Action buttons — hidden only at the top of the home hero */}
            <div
              className={cn(
                "hidden items-center gap-2 transition-[opacity,transform] duration-220 ease-out-strong md:flex",
                hideActions
                  ? "pointer-events-none -translate-y-2 opacity-0"
                  : "translate-y-0 opacity-100",
              )}
              inert={hideActions}
            >
              {/* Estos tres van sueltos en el JSX (estilos distintos), así que se
                  condicionan uno a uno: si no, se escaparían del filtro. */}
              {showPage("tu-nivel") && (
                <Link
                  to="/tu-nivel"
                  className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-rl-accent-ink border border-rl-accent-ink/50 transition-[background-color,border-color,transform] duration-[160ms] ease-out-strong hover:bg-rl-accent-ink/10 hover:border-rl-accent-ink active:scale-[0.96]"
                >
                  Tu reto
                </Link>
              )}
              {showPage("ranking") && (
                <Link
                  to="/ranking"
                  className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-white/80 border border-white/25 transition-[background-color,border-color,color,transform] duration-[160ms] ease-out-strong hover:border-white hover:text-white active:scale-[0.96]"
                >
                  Ranking
                </Link>
              )}
              {showPage("eventos") && (
                <Link
                  to="/eventos"
                  className="btn-sheen px-5 py-2 text-xs font-bold uppercase tracking-widest text-black bg-rl-accent transition-[filter,transform] duration-[160ms] ease-out-strong hover:brightness-95 active:scale-[0.96]"
                  style={{ boxShadow: "0 0 24px rgba(212,255,0,0.25)" }}
                >
                  Inscripciones
                </Link>
              )}
            </div>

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

                <div className="px-6 pt-6 pb-8 flex flex-col gap-3">
                  {visibleTopRightLinks.map((link) => (
                    <Link
                      key={link.label}
                      to={link.href}
                      onClick={closeMobileMenu}
                      className={cn(
                        "min-h-12 px-5 py-3 text-center text-sm font-bold uppercase tracking-widest transition-[filter,background-color,border-color,transform] duration-[160ms] active:scale-[0.96]",
                        // El botón sólido es "Inscripciones"; se identifica por su
                        // pageId y no por su posición, que cambia al filtrar.
                        link.pageId === "eventos"
                          ? "bg-rl-accent text-black hover:brightness-95"
                          : "border border-rl-accent-ink/50 text-rl-accent-ink hover:bg-rl-accent-ink/10",
                      )}
                    >
                      {link.label}
                    </Link>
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
