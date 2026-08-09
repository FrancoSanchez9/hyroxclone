/**
 * Brand design tokens for use in JS/inline styles and Framer Motion.
 * Keep in sync with the CSS `@theme` tokens in `globals.css`.
 * For Tailwind classes prefer the utilities (`bg-rl-accent`, `ease-out-strong`).
 */

/**
 * Relleno lima — fondos sólidos que llevan tinta oscura encima. Constante en
 * ambos temas. Es una `var()`, no un literal: un `#d4ff00` hardcodeado en un
 * inline style saltea la cascada y queda invisible sobre el papel del tema
 * light. Mirrors `--color-rl-accent`.
 */
export const ACCENT = "var(--color-rl-accent)";

/**
 * Tinta lima — color de texto, iconos, bordes finos y reglas decorativas.
 * Se oscurece a `#5a6b00` en el tema light (mismo hue, AA sobre papel).
 * Mirrors `--color-rl-accent-ink`.
 */
export const ACCENT_INK = "var(--color-rl-accent-ink)";

/**
 * Valor literal del lima de marca. Sólo para contextos que NO resuelven
 * variables CSS: canvas 2D (`ctx.fillStyle`), generación de imágenes, meta
 * tags. En cualquier otro lugar usá `ACCENT` o `ACCENT_INK`.
 */
export const ACCENT_HEX = "#d4ff00";

/** Signature easing curve. Mirrors `--ease-out-strong`. */
export { EASE } from "./animation";

/* ───────────────────────────────────────────────────────────────────────────
   PREFERENCIA DE TEMA
   Tres estados, no dos: "system" es el default y respeta el ajuste del sistema
   operativo, que es lo que la mayoría de la gente espera de un sitio que no
   tocó nunca. "light"/"dark" son la elección explícita del usuario y ganan.
   El documento sólo estampa `data-theme="light"`; el tema oscuro es la
   ausencia de atributo, así que "system" en un equipo oscuro y "dark" producen
   el mismo DOM y difieren únicamente en lo persistido.
   ─────────────────────────────────────────────────────────────────────────── */

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

/** Clave de localStorage. La comparte el script inline anti-FOUC de __root.tsx. */
export const THEME_STORAGE_KEY = "rl-theme";

/** Evento propio: `applyThemePreference` lo emite para que la UI se resincronice. */
export const THEME_CHANGE_EVENT = "rl:themechange";

const LIGHT_QUERY = "(prefers-color-scheme: light)";

/** El tema que pide el sistema operativo. En SSR se asume oscuro (el default). */
export function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia(LIGHT_QUERY).matches ? "light" : "dark";
}

/** La preferencia guardada. Cualquier valor desconocido o ilegible cae en "system". */
export function storedThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    /* localStorage no disponible (modo privado) — se usa el sistema */
  }
  return "system";
}

export function resolveThemePreference(preference: ThemePreference): ResolvedTheme {
  return preference === "system" ? systemTheme() : preference;
}

/** Lo que el documento está mostrando AHORA, leído del DOM (fuente de verdad). */
export function resolvedTheme(): ResolvedTheme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/** Aplica la preferencia al documento, la persiste y avisa a los suscriptores. */
export function applyThemePreference(preference: ThemePreference) {
  if (typeof document === "undefined") return;
  if (resolveThemePreference(preference) === "light") {
    document.documentElement.dataset.theme = "light";
  } else {
    delete document.documentElement.dataset.theme;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    /* localStorage no disponible (modo privado) — el tema aplica igual */
  }
  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT));
}

/**
 * Notifica cada vez que el tema efectivo cambia: por el toggle, por otra
 * pestaña (evento `storage`) o porque el sistema pasó a oscuro mientras la
 * preferencia es "system". Devuelve la función para desuscribirse.
 */
export function subscribeToTheme(onChange: (theme: ResolvedTheme) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const notify = () => onChange(resolvedTheme());

  const onSystemChange = () => {
    // Sólo manda el sistema si el usuario no eligió explícitamente.
    if (storedThemePreference() !== "system") return;
    applyThemePreference("system");
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
    applyThemePreference(storedThemePreference());
  };

  const media = window.matchMedia?.(LIGHT_QUERY);
  media?.addEventListener("change", onSystemChange);
  window.addEventListener(THEME_CHANGE_EVENT, notify);
  window.addEventListener("storage", onStorage);

  return () => {
    media?.removeEventListener("change", onSystemChange);
    window.removeEventListener(THEME_CHANGE_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
