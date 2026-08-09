import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  applyThemePreference,
  storedThemePreference,
  subscribeToTheme,
  type ThemePreference,
} from "@/lib/theme";

/**
 * Ciclo de tres estados: sistema → claro → oscuro → sistema. "Seguir el
 * sistema" es el default y el primer paso del ciclo, no una opción escondida:
 * quien nunca tocó el switch ya está ahí, y quien se pasó de vuelta puede
 * devolverle el control al sistema operativo sin borrar localStorage.
 *
 * El icono muestra el estado ACTUAL, no el siguiente, y la etiqueta accesible
 * anuncia hacia dónde va — de otro modo el botón es un acertijo para quien lo
 * escucha con lector de pantalla.
 */
const CYCLE: Record<ThemePreference, ThemePreference> = {
  system: "light",
  light: "dark",
  dark: "system",
};

const LABEL: Record<ThemePreference, string> = {
  system: "Tema: siguiendo el sistema. Cambiar a tema claro",
  light: "Tema: claro. Cambiar a tema oscuro",
  dark: "Tema: oscuro. Seguir el tema del sistema",
};

export function ThemeToggle({ className }: { className?: string }) {
  const [preference, setPreference] = useState<ThemePreference>("system");

  // El script inline de __root.tsx ya aplicó el tema antes de la hidratación;
  // aquí sólo se lee la preferencia persistida y se escuchan los cambios que
  // vengan de otra pestaña o del propio sistema operativo.
  useEffect(() => {
    setPreference(storedThemePreference());
    return subscribeToTheme(() => setPreference(storedThemePreference()));
  }, []);

  const toggle = () => {
    const next = CYCLE[preference];
    setPreference(next);
    applyThemePreference(next);
  };

  const Icon = preference === "system" ? Monitor : preference === "light" ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={LABEL[preference]}
      title={LABEL[preference]}
      className={cn(
        "flex h-11 w-11 cursor-pointer items-center justify-center text-white/70 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96]",
        className,
      )}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
