import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { NotFoundView } from "./components/ui/NotFoundView";
import { VISIBILITY_TTL_MS } from "./lib/ttl-cache";

export function getRouter() {
  return createRouter({
    routeTree,
    defaultPreload: "intent",
    // Con staleTime 0, pasar el cursor por la navbar reejecutaba el loader de cada
    // ruta en cada pasada — y en /ranking y /eventos eso es una consulta a Supabase
    // por barrido. Se alinea con el TTL de la caché de visibilidad para que el
    // precargado y el servidor caduquen a la vez.
    defaultPreloadStaleTime: VISIBILITY_TTL_MS,
    scrollRestoration: true,
    // Una página apagada lanza notFound() desde su beforeLoad: la ruta existe, así
    // que el comodín /$ no la cubre y sin esto no habría nada que pintar.
    defaultNotFoundComponent: NotFoundView,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

export default getRouter;
