import { ClientOnly, useLoaderData } from "@tanstack/react-router";
import { PageVisibilityProvider } from "@/components/layout/PageVisibilityContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CookieBanner } from "@/components/ui/CookieBanner";
import { RouteOutlet } from "@/components/layout/RouteOutlet";
import { IdleToaster } from "@/components/layout/IdleToaster";

export function RootLayout() {
  // Se lee por identificador de ruta y no importando `Route` desde @/routes/__root:
  // ese import es circular (la raíz importa este componente) y devolvía undefined al
  // inicializar, así que el contexto quedaba vacío y no ocultaba ningún enlace.
  const { pages } = useLoaderData({ from: "__root__" });

  return (
    <PageVisibilityProvider value={pages}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:uppercase focus:tracking-widest focus:text-black focus:bg-white focus:outline-2 focus:outline-black focus:outline-offset-2"
      >
        Saltar al contenido
      </a>
      <Navbar />
      <main id="main-content">
        <RouteOutlet />
      </main>
      <Footer />
      <CookieBanner />
      <ClientOnly>
        <IdleToaster />
      </ClientOnly>
    </PageVisibilityProvider>
  );
}
