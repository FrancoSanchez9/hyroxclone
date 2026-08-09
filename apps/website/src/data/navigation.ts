export interface NavItem {
  label: string;
  href?: string;
  children?: NavItem[];
  /**
   * Fila de `site_pages` a la que corresponde el enlace. Es explícito y no
   * derivado del href para que la Navbar no tenga que adivinar el id, y para que
   * cambiar una URL no desconecte silenciosamente el interruptor del panel.
   */
  pageId?: string;
}

export const navItems: NavItem[] = [
  { label: "Eventos", href: "/eventos", pageId: "eventos" },
  { label: "La Carrera", href: "/la-carrera", pageId: "la-carrera" },
  { label: "Campeonatos", href: "/campeonatos", pageId: "campeonatos" },
  { label: "Preparación", href: "/preparacion", pageId: "preparacion" },
  { label: "Tu Nivel", href: "/tu-nivel", pageId: "tu-nivel" },
  { label: "Gimnasios", href: "/gimnasios", pageId: "gimnasios" },
  { label: "FAQ", href: "/faq", pageId: "faq" },
];

export const topRightLinks = [
  { label: "Tu reto", href: "/tu-nivel", pageId: "tu-nivel" },
  { label: "Inscripciones", href: "/eventos", pageId: "eventos" },
  { label: "Ranking", href: "/ranking", pageId: "ranking" },
];
