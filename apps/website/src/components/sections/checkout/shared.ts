export type Step = "identify" | "details" | "payment" | "done";

export const STEP_LABELS: Record<Step, string> = {
  // "Identifícate" leía como requisito de cuenta en un paso donde comprar de invitado
  // es la ruta principal; el nombre del paso ya no promete algo que no se exige.
  identify: "Inicio",
  details: "Datos",
  payment: "Pago",
  done: "Listo",
};
export const STEP_ORDER: Step[] = ["identify", "details", "payment", "done"];

export const isEmail = (v: string) => /.+@.+\..+/.test(v);
export const money = (n: number, currency = "MXN") => `$${n.toLocaleString("es-MX")} ${currency}`;

// Shared input styling — mirrors the login page.
export const inputCls =
  "w-full border border-white/15 bg-white/[0.04] py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-white/40 transition-[border-color] duration-150 focus:border-rl-accent-ink focus:outline-none";
// Misma caja sin hueco para icono. Antes se derivaba con `inputCls.replace("pl-11", …)`,
// que es una dependencia silenciosa: cambiar la constante rompía los campos cortos.
export const inputBareCls =
  "w-full border border-white/15 bg-white/[0.04] px-4 py-3.5 text-sm text-white placeholder:text-white/40 transition-[border-color] duration-150 focus:border-rl-accent-ink focus:outline-none";
// El borde de error tiene que ganarle al borde base y al de foco, por eso repite ambos.
export const inputErrorCls = "border-rl-danger focus:border-rl-danger";
export const labelCls = "text-[10px] font-bold uppercase tracking-widest text-white/60";
export const fieldErrorCls = "text-xs font-medium text-rl-danger";

// ── Validación de tarjeta ────────────────────────────────────────────────────
// El cobro es simulado, pero los campos no pueden serlo: si el formulario acepta
// cualquier cosa hoy, el día que se conecte un PSP real el error llega desde el
// otro lado del mundo, tarde y en inglés. Validar aquí es lo que hace que ese
// cambio sea sólo cambiar el `pay()`.

export const onlyDigits = (v: string) => v.replace(/\D+/g, "");

/** Agrupa de 4 en 4 y corta en 19 dígitos (máximo de un PAN). */
export function formatCardNumber(value: string) {
  const digits = onlyDigits(value).slice(0, 19);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

/** MM/AA con la diagonal puesta por nosotros: el usuario sólo teclea números. */
export function formatExpiry(value: string) {
  const digits = onlyDigits(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export const formatCvc = (value: string) => onlyDigits(value).slice(0, 4);

/** Algoritmo de Luhn: atrapa el dígito tecleado al revés antes de mandar nada. */
export function isLuhnValid(value: string) {
  const digits = onlyDigits(value);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

/** MM/AA válida y no vencida. El mes en curso todavía sirve. */
export function isExpiryValid(value: string, now: Date = new Date()) {
  const digits = onlyDigits(value);
  if (digits.length !== 4) return false;
  const month = Number(digits.slice(0, 2));
  if (month < 1 || month > 12) return false;
  const year = 2000 + Number(digits.slice(2));
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;
  // Nadie emite una tarjeta a 20 años: un año absurdo es un dedazo, no una tarjeta.
  return year <= currentYear + 20;
}

export const isCvcValid = (value: string) => /^\d{3,4}$/.test(onlyDigits(value));
