import { createFileRoute } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { getSectionVisibility, isVisible } from "@/lib/site-sections";
import { QuizSection } from "@/components/sections/tu-nivel/QuizSection";

function TuNivelPage() {
  const sections = Route.useLoaderData();
  // Un solo bloque: el interruptor útil aquí es el de página, pero la fila existe
  // para que la página aparezca en el panel con su grupo.
  return isVisible(sections, "tu-nivel.quiz") ? <QuizSection /> : null;
}

export const Route = createFileRoute("/tu-nivel")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("tu-nivel"),
  loader: () => getSectionVisibility(),
  head: () => ({
    meta: [
      { title: "Tu Nivel | runluv® — Encuentra Tu Desafío" },
      {
        name: "description",
        content:
          "Responde algunas preguntas y descubre qué desafío de runluv® se adapta mejor a ti.",
      },
    ],
  }),
  component: TuNivelPage,
});
