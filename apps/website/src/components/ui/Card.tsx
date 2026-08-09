import { cn } from "@/lib/utils";

/**
 * Superficies canónicas. El repo tenía ocho fondos de tarjeta distintos escritos
 * a mano; estas cinco variantes cubren todos los casos reales para que no haya
 * que inventar el sexto:
 *
 * - `default`   — la tarjeta incumbente (bg-rl-card2 + grano). No cambia.
 * - `canvas`    — al ras del lienzo; para tarjetas que no deben despegarse.
 * - `raised`    — un escalón por encima del lienzo (bg-rl-surface-raised).
 * - `overlay`   — el escalón más alto: menús, popovers, hojas (bg-rl-surface-overlay).
 * - `glass`     — panel translúcido (glass-panel).
 *
 * `highlight` es un modificador de borde superior y se puede combinar con
 * cualquier superficie vía la prop `highlight`.
 */
type CardVariant = "default" | "canvas" | "raised" | "overlay" | "glass" | "highlight";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  hover?: boolean;
  /** Filo lima superior: marca la tarjeta destacada de un grupo. */
  highlight?: boolean;
  /** Ambient lime glow around the card (aurora design system). */
  glow?: boolean;
}

const surfaceClasses: Record<CardVariant, string> = {
  default: "rl-surface-card border bg-rl-card2 border-rl-border-subtle texture-grain",
  canvas: "rl-surface-card border bg-rl-surface-canvas border-rl-border-subtle",
  raised: "rl-surface-card border bg-rl-surface-raised border-rl-border-subtle",
  overlay: "rl-surface-card border bg-rl-surface-overlay border-rl-border-strong",
  glass: "glass-panel",
  // Conservada por compatibilidad: es `default` + filo superior.
  highlight: "rl-surface-card border bg-rl-card2 border-rl-border-subtle texture-grain",
};

function Card({
  className,
  variant = "default",
  hover = false,
  highlight = false,
  glow = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-lg text-rl-text-primary",
        surfaceClasses[variant],
        (highlight || variant === "highlight") && "border-t-2 border-t-white",
        glow && "glow-accent",
        hover &&
          "transition-[outline-color] duration-150 outline outline-1 outline-transparent hover:outline-white",
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />;
}

function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-6 pt-0", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center p-6 pt-0", className)} {...props} />;
}

export { Card, CardHeader, CardContent, CardFooter };
