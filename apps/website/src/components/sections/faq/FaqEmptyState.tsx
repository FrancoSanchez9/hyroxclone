import { Link } from "@tanstack/react-router";

export function FaqEmptyState({
  query,
  onClearQuery,
}: {
  query: string;
  onClearQuery: () => void;
}) {
  return (
    <div className="border-y border-rl-border-subtle py-12 sm:py-16">
      {/* El `role="status"` envolvía también los dos botones. Una región viva no
          debe contener controles: el lector de pantalla los relee en cada
          pulsación de la búsqueda y el foco puede quedar en un nodo que se
          reanuncia. Se acota al mensaje; las acciones quedan fuera. */}
      <div role="status">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-rl-accent-ink">
          Sin coincidencias
        </p>
        <h2 className="mt-3 max-w-2xl text-balance text-4xl leading-none text-white sm:text-5xl">
          No encontramos “{query}”
        </h2>
        <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-rl-text-secondary">
          Prueba con una palabra más corta, revisa la ortografía o contacta a nuestro equipo.
        </p>
      </div>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onClearQuery}
          className="inline-flex min-h-12 items-center justify-center bg-rl-accent px-6 text-sm font-bold uppercase tracking-widest text-black transition-[filter,transform] duration-160 hover:brightness-95 active:scale-[0.96]"
        >
          Ver todas las preguntas
        </button>
        <Link
          to="/contacto"
          className="inline-flex min-h-12 items-center justify-center border border-rl-border-strong px-6 text-sm font-bold uppercase tracking-widest text-white transition-[border-color,color,transform] duration-160 hover:border-rl-accent-ink hover:text-rl-accent-ink active:scale-[0.96]"
        >
          Contactar al equipo
        </Link>
      </div>
    </div>
  );
}
