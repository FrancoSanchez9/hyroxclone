import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { NotFoundView } from "./components/ui/NotFoundView";

export function getRouter() {
  return createRouter({
    routeTree,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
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
