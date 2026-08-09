import { cn } from "@/lib/utils";
import type { ComponentPropsWithRef, ElementType } from "react";

/**
 * Botón único del sistema.
 *
 * `accent` es el CTA de marca (relleno lima). Existía en 50 sitios como estilo
 * escrito a mano porque aquí no había variante para él; ahora es la variante
 * canónica y nadie debería volver a pintar `background: ACCENT` en línea.
 *
 * Regla de tinta (documentada en globals.css): sobre relleno lima la tinta es
 * `text-black` a propósito — es el único caso en que un literal `*-black` es
 * correcto, porque `--color-rl-accent` no se invierte en tema claro.
 */
type ButtonVariant = "accent" | "accent-outline" | "primary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

/** Una sola duración para todo el sistema; antes convivían 150/160/200/220 ms. */
const DURATION = "duration-150";

interface ButtonOwnProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
}

type ButtonProps<C extends ElementType = "button"> = ButtonOwnProps & {
  as?: C;
} & Omit<ComponentPropsWithRef<C>, keyof ButtonOwnProps | "as">;

const variantClasses: Record<ButtonVariant, string> = {
  // Relleno lima + tinta negra + resplandor por clase (nunca boxShadow inline).
  accent:
    "bg-rl-accent text-black border-transparent font-bold uppercase tracking-widest hover:brightness-95",
  // Hermano fantasma del CTA: misma familia, sin peso de relleno.
  "accent-outline":
    "bg-transparent text-rl-accent-ink border border-rl-accent-ink/50 font-bold uppercase tracking-widest hover:bg-rl-accent-ink/10 hover:border-rl-accent-ink",
  primary:
    "bg-rl-text-primary text-rl-surface-canvas border-transparent hover:bg-rl-text-primary/90 font-semibold",
  outline: "bg-transparent text-white border border-white hover:bg-white/10",
  ghost: "bg-transparent text-white border-transparent hover:text-white/70 hover:bg-white/5",
};

/**
 * Escala fija: sm=h-9, md=h-11, lg=h-12. `sm` queda por debajo de los 44 px de
 * área táctil, así que la recupera con un pseudo-elemento invisible en vez de
 * crecer visualmente.
 */
const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs gap-1.5 before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-['']",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-12 px-7 text-base gap-2.5",
};

export function Button<C extends ElementType = "button">({
  className,
  variant = "primary",
  size = "md",
  as,
  disabled,
  children,
  ...props
}: ButtonProps<C>) {
  const Component = (as ?? "button") as ElementType;
  const isAccent = variant === "accent";
  // `disabled` sólo es un atributo válido en <button>. Con `as={Link}` se traduce
  // a aria-disabled, que sí comunica el estado a un lector de pantalla.
  const isNativeButton = Component === "button";

  return (
    <Component
      className={cn(
        "relative inline-flex items-center justify-center rounded-none font-medium tracking-wide",
        "select-none outline-none cursor-pointer",
        "transition-[transform,background-color,border-color,color,filter,opacity]",
        DURATION,
        "ease-out-strong",
        "active:scale-[0.96]",
        "focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-rl-surface-canvas",
        // Deshabilitado legible: se apaga el color, no sólo la opacidad, y el
        // cursor lo anuncia antes del clic.
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:saturate-50 disabled:active:scale-100",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-45 aria-disabled:saturate-50",
        variantClasses[variant],
        // El resplandor se apaga con el botón: un CTA muerto que sigue brillando
        // miente sobre su estado.
        isAccent && !disabled && "glow-accent-sm",
        // El destello necesita `overflow: hidden`, que recortaría el área táctil
        // ampliada de `sm`; por eso sólo va en los tamaños que ya miden 44 px.
        isAccent && size !== "sm" && "btn-sheen",
        sizeClasses[size],
        className,
      )}
      {...(isNativeButton ? { disabled } : disabled ? { "aria-disabled": true } : null)}
      {...props}
    >
      {children}
    </Component>
  );
}
