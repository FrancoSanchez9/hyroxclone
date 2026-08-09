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
      {/* `focus:bg-white` + `focus:text-black` daba 1.0:1 en tema claro: el fondo
          se invierte a tinta (--color-white sí voltea) y el texto no
          (--color-black no voltea), así que el primer elemento enfocable del
          sitio desaparecía. Con tokens semánticos el par se mueve junto. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:uppercase focus:tracking-widest focus:bg-rl-surface-raised focus:text-rl-text-primary focus:outline-2 focus:outline-rl-focus focus:outline-offset-2"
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
