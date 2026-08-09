import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/Button";

/**
 * El 404 vive aquí y no dentro de la ruta comodín porque ahora lo pintan dos
 * caminos distintos: una URL que no matchea ninguna ruta (routes/$.tsx) y una
 * ruta que sí existe pero está apagada desde el panel (defaultNotFoundComponent).
 */
export function NotFoundView() {
  return (
    // `div`, no `main`: los dos caminos que pintan este 404 pasan por el
    // RouteOutlet, que ya vive dentro del `<main id="main-content">` de
    // RootLayout.
    <div className="flex min-h-dvh flex-col items-center justify-center bg-rl-dark px-4 text-center">
      {/* React 19 sube esta etiqueta al <head>. Va aquí y no en el `head` de cada
          ruta porque una página apagada sigue emitiendo el title y la descripción
          que tiene declarados: el 404 es lo que Google respeta, pero mientras la
          URL siga en el sitemap conviene decirlo también de forma explícita. */}
      <meta name="robots" content="noindex, nofollow" />
      <p
        className="text-[clamp(8rem,30vw,18rem)] leading-none text-white"
        style={{ fontFamily: "'Bebas Neue', sans-serif" }}
      >
        404
      </p>
      <h1
        className="mt-2 text-[clamp(1.5rem,6vw,3rem)] leading-none tracking-tight text-white"
        style={{ fontFamily: "'Bebas Neue', sans-serif" }}
      >
        PÁGINA NO ENCONTRADA
      </h1>
      <p className="mt-4 max-w-sm text-sm text-white/70">
        La página que buscas no existe o fue movida.
      </p>
      {/* El botón ES el enlace: un <button> dentro de un <a> es HTML inválido y
          duplica la parada de tabulación. */}
      <Button as={Link} to="/" size="lg" variant="accent" className="mt-10">
        Volver al inicio
      </Button>
    </div>
  );
}
