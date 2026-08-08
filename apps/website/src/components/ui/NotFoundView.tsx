import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/Button";

/**
 * El 404 vive aquí y no dentro de la ruta comodín porque ahora lo pintan dos
 * caminos distintos: una URL que no matchea ninguna ruta (routes/$.tsx) y una
 * ruta que sí existe pero está apagada desde el panel (defaultNotFoundComponent).
 */
export function NotFoundView() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-rl-dark px-4 text-center">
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
      <p className="mt-4 max-w-sm text-sm text-white/50">
        La página que buscas no existe o fue movida.
      </p>
      <Link to="/">
        <Button size="lg" variant="primary" className="mt-10">
          Volver al inicio
        </Button>
      </Link>
    </main>
  );
}
