import { Link, useLoaderData } from "@tanstack/react-router";
import { isPageVisible } from "@/lib/site-pages";
import logoSrc from "@/assets/logo-mark.webp";

function InstagramIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
    </svg>
  );
}

// `pageId` ata cada enlace a su fila de `site_pages`: un enlace de footer que
// apunta a una página apagada devolvería 404, que es justo lo que apagarla evitaba.
const footerColumns = [
  {
    heading: "Competir",
    links: [
      { label: "Eventos", href: "/eventos", pageId: "eventos" },
      { label: "La Carrera", href: "/la-carrera", pageId: "la-carrera" },
      { label: "Campeonatos", href: "/campeonatos", pageId: "campeonatos" },
      { label: "Tu Nivel", href: "/tu-nivel", pageId: "tu-nivel" },
    ],
  },
  {
    heading: "Prepararse",
    links: [
      { label: "Preparación", href: "/preparacion", pageId: "preparacion" },
      { label: "Gimnasios Afiliados", href: "/gimnasios", pageId: "gimnasios" },
      { label: "Afiliaciones", href: "/afiliaciones", pageId: "afiliaciones" },
    ],
  },
  {
    heading: "Comunidad",
    links: [
      { label: "Voluntario", href: "/voluntario", pageId: "voluntario" },
      { label: "FAQ", href: "/faq", pageId: "faq" },
      { label: "Contacto", href: "/contacto", pageId: "contacto" },
    ],
  },
];

export function Footer() {
  const { pages } = useLoaderData({ from: "__root__" });

  // Una columna que se queda sin enlaces se va entera: un encabezado suelto se lee
  // como si el sitio estuviera roto.
  const visibleColumns = footerColumns
    .map((col) => ({ ...col, links: col.links.filter((l) => isPageVisible(pages, l.pageId)) }))
    .filter((col) => col.links.length > 0);

  return (
    <footer
      style={{
        background: "var(--color-rl-surface-canvas)",
        borderTop: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-8">
        {/* Top: logo + columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 mb-14">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link to="/" aria-label="runluv® — inicio">
              <img
                src={logoSrc}
                alt="runluv®"
                width={413}
                height={119}
                className="rl-logo h-8 w-auto mb-5"
                loading="lazy"
              />
            </Link>
            <div className="mt-6 flex gap-3">
              <a
                href="https://www.instagram.com/runluv.mx"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center w-11 h-11 text-white/60 hover:text-white transition-[color,transform] duration-150 active:scale-[0.96]"
                style={{
                  background: "var(--color-rl-surface-raised)",
                  border: "1px solid color-mix(in srgb, var(--color-white) 10%, transparent)",
                }}
                aria-label="RunLuv en Instagram"
              >
                <InstagramIcon />
              </a>
              <a
                href="https://www.linkedin.com/company/runluv"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center w-11 h-11 text-white/60 hover:text-white transition-[color,transform] duration-150 active:scale-[0.96]"
                style={{
                  background: "var(--color-rl-surface-raised)",
                  border: "1px solid color-mix(in srgb, var(--color-white) 10%, transparent)",
                }}
                aria-label="RunLuv en LinkedIn"
              >
                <LinkedInIcon />
              </a>
            </div>
          </div>

          {/* Columns */}
          {visibleColumns.map((col) => (
            <div key={col.heading}>
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/50 mb-4">
                {col.heading}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-white/60 hover:text-white transition-colors duration-150"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6"
          style={{ borderTop: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)" }}
        >
          <p className="text-xs text-white/55">© RunLuv® 2026 · Todos los derechos reservados</p>
          <div className="flex gap-6">
            <Link
              to="/privacidad"
              className="text-xs text-white/55 hover:text-white transition-colors duration-150"
            >
              Privacidad
            </Link>
            <Link
              to="/terminos"
              className="text-xs text-white/55 hover:text-white transition-colors duration-150"
            >
              Términos
            </Link>
            <Link
              to="/contacto"
              className="text-xs text-white/55 hover:text-white transition-colors duration-150"
            >
              Contacto
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
