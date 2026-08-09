import { Link } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { usePageVisibility } from "@/components/layout/PageVisibilityContext";
import { isPageVisible, pageIdFromPath } from "@/lib/site-pages";

type LinkProps = ComponentProps<typeof Link>;

/**
 * Enlace interno que desaparece si la página destino está apagada.
 *
 * Existe porque filtrar solo la navegación deja el sitio lleno de callejones sin
 * salida: apagar /eventos quitaba el enlace del menú, pero el home seguía con
 * cuatro botones "Inscríbete" que llevaban a un 404. Para el visitante eso no se
 * distingue de un sitio roto.
 *
 * Se renderiza null en vez de un texto inerte porque todos estos enlaces son
 * llamadas a la acción: un botón que no lleva a ningún lado estorba más que su
 * ausencia. Para un enlace dentro de un párrafo haría falta otra estrategia.
 */
export function PageLink({ to, children, ...rest }: LinkProps) {
  const pages = usePageVisibility();
  const id = typeof to === "string" ? pageIdFromPath(to) : null;
  if (id && !isPageVisible(pages, id)) return null;

  return (
    <Link to={to} {...rest}>
      {children}
    </Link>
  );
}
