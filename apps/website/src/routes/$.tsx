import { createFileRoute } from "@tanstack/react-router";
import { NotFoundView } from "@/components/ui/NotFoundView";

export const Route = createFileRoute("/$")({
  head: () => ({
    meta: [
      { title: "Página no encontrada | runluv®" },
      {
        name: "description",
        content:
          "La página que buscas no existe. Vuelve al inicio o explora los eventos runluv® disponibles en México.",
      },
    ],
  }),
  component: NotFoundView,
});
