import { createFileRoute } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { getSectionVisibility, isVisible } from "@/lib/site-sections";
import { LaCarreraHeroSection } from "@/components/sections/la-carrera/LaCarreraHeroSection";
import { FormatSection } from "@/components/sections/la-carrera/FormatSection";
import { DivisionsSection } from "@/components/sections/la-carrera/DivisionsSection";
import { RulesSection } from "@/components/sections/la-carrera/RulesSection";
import { RulesByModalitySection } from "@/components/sections/la-carrera/RulesByModalitySection";
import { BottomCTA } from "@/components/sections/la-carrera/BottomCTA";

function LaCarreraPage() {
  const sections = Route.useLoaderData();
  // Los ids son los de `site_sections` con page_id='la-carrera'.
  const show = (id: string) => isVisible(sections, id);

  return (
    <>
      {show("la-carrera.hero") && <LaCarreraHeroSection />}
      {/* Las secciones de abajo llevan `rl-deferred-section` en su propia raíz
          (`content-visibility: auto`): el navegador no las maqueta ni las pinta hasta
          que se acercan al viewport. El hero se queda fuera, es lo primero que se ve. */}
      {show("la-carrera.formato") && <FormatSection />}
      {show("la-carrera.divisiones") && <DivisionsSection />}
      {show("la-carrera.reglas-modalidad") && <RulesByModalitySection />}
      {show("la-carrera.reglas") && <RulesSection />}
      {show("la-carrera.cta") && <BottomCTA />}
    </>
  );
}

export const Route = createFileRoute("/la-carrera")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("la-carrera"),
  loader: () => getSectionVisibility(),
  head: () => ({
    meta: [
      { title: "La Carrera | runluv® — Corre sobre circuitos de clase mundial" },
      {
        name: "description",
        content:
          "runluv® transforma los autódromos de México en pistas para corredores. Descubre el formato, las modalidades, las categorías y las reglas antes de competir.",
      },
    ],
  }),
  component: LaCarreraPage,
});
