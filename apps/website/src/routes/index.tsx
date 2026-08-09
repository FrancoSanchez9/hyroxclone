import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { getEvents, getSeasonPass, nextEvent } from "@/lib/events";
import { getSectionVisibility, isVisible } from "@/lib/site-sections";
import { HeroSection } from "@/components/sections/HeroSection";
import { WhatIsRunluvSection } from "@/components/sections/WhatIsRunluvSection";
import { RaceFormatSection } from "@/components/sections/RaceFormatSection";
import { StatsSection } from "@/components/sections/StatsSection";
import { UpcomingEventsSection } from "@/components/sections/UpcomingEventsSection";
import { SeasonPassSection } from "@/components/sections/SeasonPassSection";
import { Reveal } from "@/components/ui/Reveal";

function HomePage() {
  const { events, seasonPass, sections } = Route.useLoaderData();
  // Los ids son los de la tabla `site_sections`; el admin los apaga desde el panel.
  const show = (id: string) => isVisible(sections, id);

  return (
    <>
      {show("hero") && <HeroSection event={nextEvent(events)} />}
      {/* Todo lo que va debajo del pliegue se marca como diferido: `content-visibility:
          auto` deja que el navegador se salte su layout y su pintado hasta que están
          cerca del viewport. El hero queda fuera a propósito — es lo primero que se ve. */}
      {show("que-es") && (
        <Reveal className="rl-deferred-section">
          <WhatIsRunluvSection />
        </Reveal>
      )}
      {show("desafios") && (
        <Reveal className="rl-deferred-section">
          <RaceFormatSection />
        </Reveal>
      )}
      {show("stats") && (
        <Reveal className="rl-deferred-section">
          <StatsSection />
        </Reveal>
      )}
      {show("eventos") && (
        <Reveal className="rl-deferred-section">
          <UpcomingEventsSection events={events} />
        </Reveal>
      )}
      {show("pase") && (
        <Reveal className="rl-deferred-section">
          <SeasonPassSection seasonPass={seasonPass} events={events} />
        </Reveal>
      )}
    </>
  );
}

export const Route = createFileRoute("/")({
  // Las tres lecturas van en paralelo: son independientes y el home no se pinta
  // hasta que las tres vuelvan.
  loader: async () => {
    const [events, seasonPass, sections] = await Promise.all([
      getEvents(),
      getSeasonPass(),
      getSectionVisibility(),
    ]);
    return { events, seasonPass, sections };
  },
  head: () => ({
    meta: seo({
      title: "runluv® · Corre los autódromos de México y descubre tu límite",
      description:
        "runluv® transforma los autódromos de México en pistas para corredores. Elige tu reto, corre el circuito y vuelve por más cada temporada. Inscríbete en el próximo evento.",
      keywords:
        "runluv, carrera, running México, autódromo, correr en pista F1, Hermanos Rodríguez, eventos deportivos México, maratón",
    }),
  }),
  component: HomePage,
});
