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
