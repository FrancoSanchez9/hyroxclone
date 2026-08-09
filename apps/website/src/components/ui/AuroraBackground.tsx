import { cn } from "@/lib/utils";

type Intensity = "strong" | "subtle";

/**
 * Fondo aurora — tres campos de color desenfocados (lima → esmeralda → cian) que
 * derivan en órbitas independientes. Animación CSS pura (segura en SSR, sólo
 * compositor): corre desde el primer pintado y se colapsa bajo
 * `prefers-reduced-motion` por la regla global. La sección padre debe ser
 * `relative overflow-hidden`.
 *
 * PRESUPUESTO: como máximo UNA por viewport. Cada instancia son tres capas de
 * `blur(80px)` a 45–55vmax animadas en bucle; el home llegó a montar cuatro a la
 * vez (hero, desafíos, próximas carreras y pase) = doce capas concurrentes, y el
 * coste es de composición pura, así que no se nota en el perfil de JS pero sí en
 * la batería y en la fluidez del scroll. Hoy en el home sólo la usa el hero. Si
 * una sección necesita atmósfera, un gradiente radial estático cuesta cero.
 */
export function AuroraBackground({
  intensity = "subtle",
  className,
}: {
  intensity?: Intensity;
  className?: string;
}) {
  const strong = intensity === "strong";
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
      style={{ opacity: strong ? 1 : 0.55 }}
    >
      <div className="aurora-blob aurora-a -top-[20%] -left-[10%] h-[55vmax] w-[55vmax]" />
      <div className="aurora-blob aurora-b top-[30%] -right-[15%] h-[45vmax] w-[45vmax]" />
      <div className="aurora-blob aurora-c -bottom-[25%] left-[20%] h-[50vmax] w-[50vmax]" />
    </div>
  );
}
