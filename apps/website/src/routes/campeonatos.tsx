import { createFileRoute } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { getSectionVisibility, isVisible } from "@/lib/site-sections";
import { ChampionshipHero } from "@/components/sections/campeonatos/ChampionshipHero";
import { QualifySection } from "@/components/sections/campeonatos/QualifySection";
import { Elite15Section } from "@/components/sections/campeonatos/Elite15Section";
import { ChampionshipTeaserSection } from "@/components/sections/campeonatos/ChampionshipTeaserSection";
import { BeyondMexicoSection } from "@/components/sections/campeonatos/BeyondMexicoSection";
import { CTASection } from "@/components/sections/campeonatos/CTASection";
// SEASON_NAME solo sobrevive como respaldo del title: `loaderData` es opcional en el
// tipo del head, así que en preload puede evaluarse sin datos cargados.
import { SEASON_NAME } from "@/data/season";
import { getEvents } from "@/lib/events";
import { seasonName, seasonYearRange } from "@/lib/season";

function CampeonatosPage() {
  const { events, sections } = Route.useLoaderData();
  const show = (id: string) => isVisible(sections, id);
  // Se calcula una vez en la ruta y baja como texto: los bloques quedan presentacionales.
  const season = seasonName(events);
  const range = seasonYearRange(events);

  return (
    <>
      {show("campeonatos.hero") && <ChampionshipHero seasonName={season} yearRange={range} />}
      {show("campeonatos.clasifica") && <QualifySection events={events} />}
      {show("campeonatos.elite15") && <Elite15Section />}
      {show("campeonatos.teaser") && <ChampionshipTeaserSection />}
      {show("campeonatos.mas-alla") && (
        <BeyondMexicoSection seasonName={season} yearRange={range} />
      )}
      {show("campeonatos.cta") && <CTASection seasonName={season} />}
    </>
  );
}

export const Route = createFileRoute("/campeonatos")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("campeonatos"),
  // Las dos lecturas van en paralelo: son independientes entre sí.
  loader: async () => {
    const [events, sections] = await Promise.all([getEvents(), getSectionVisibility()]);
    return { events, sections };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData ? seasonName(loaderData.events) : SEASON_NAME} | runluv® — Rankings y Gran Final`,
      },
      {
        name: "description",
        content:
          "runluv® llega a México con su primera temporada nacional: 4 sedes clasificatorias y la Gran Final en el Autódromo Hermanos Rodríguez, Ciudad de México.",
      },
    ],
  }),
  component: CampeonatosPage,
});
