import { cn } from "@/lib/utils";

/**
 * `danger` / `warning` / `success` existen para que los estados no se sigan
 * escribiendo con rojos, ámbares y verdes sueltos de la paleta de Tailwind:
 * son los tokens bitemáticos del sistema.
 */
type BadgeVariant =
  | "yellow"
  | "dark"
  | "outline"
  | "accent"
  | "accent-outline"
  | "danger"
  | "warning"
  | "success";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, string> = {
  yellow: "bg-rl-text-primary text-rl-surface-canvas border-transparent",
  dark: "bg-rl-card2 text-white border-transparent",
  outline: "bg-transparent text-current border-current",
  accent: "bg-rl-accent text-black border-transparent",
  "accent-outline": "bg-transparent text-rl-accent-ink border-rl-accent-ink/50",
  danger: "bg-transparent text-rl-danger border-rl-danger/50",
  warning: "bg-transparent text-rl-warning border-rl-warning/50",
  success: "bg-transparent text-rl-success border-rl-success/50",
};

export function Badge({ variant = "yellow", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider",
        variantStyles[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
