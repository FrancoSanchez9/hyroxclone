/**
 * Normalización de teléfonos mexicanos a E.164 canónico: "+52" + 10 dígitos.
 *
 * Existe porque `auth.users.phone` de Supabase es único sobre la CADENA literal:
 * "+525512345678" y "+5215512345678" son dos usuarios distintos para la base, aunque
 * sean la misma persona. WhatsApp arrastra el "1" histórico y la gente todavía teclea
 * "044"/"045", así que si esta función tiene un hueco el mismo corredor termina con
 * dos cuentas, dos pasaportes y órdenes partidas. Limpiar eso a mano en producción es
 * el desastre que esta función previene, y por eso va cubierta con tests.
 *
 * Decisión: solo México. Cualquier otro código de país se rechaza en vez de
 * "adivinarse", porque la base tiene un check `^\+52[0-9]{10}$` y un número extranjero
 * mal traducido es peor que un rechazo claro.
 */

/** Los 10 dígitos nacionales: NDC + suscriptor. Ningún NDC mexicano empieza en 0 o 1. */
const NATIONAL = /^[2-9][0-9]{9}$/;

/** Formato canónico que acepta la base y que Supabase Auth guarda tal cual. */
export const E164_MX = /^\+52[0-9]{10}$/;

/**
 * Quita el ruido de escritura (espacios, guiones, paréntesis, puntos) y el prefijo
 * telefónico según la LONGITUD total, no según los primeros dígitos. La longitud es
 * lo único que desambigua: "525512345678" son 12 dígitos con lada de país, mientras
 * que un hipotético local de 10 que empezara en "52" no debe perderlos.
 */
function stripPrefixes(digits: string): string | null {
  const n = digits.length;
  if (n === 10) return digits;
  // El "1" que agregaba el marcado a móvil y que WhatsApp sigue mostrando.
  //
  // AMBIGÜEDAD CONOCIDA: "1" + 10 dígitos es indistinguible de un número de EE.UU. o
  // Canadá tecleado sin "+". No hay diferencia estructural entre los dos, así que no
  // se puede resolver: se resuelve a favor de México porque es un sitio mexicano y el
  // "1" heredado es lo que la gente copia de WhatsApp todos los días. Quien marque un
  // número extranjero DEBE escribir el "+", y con "+" sí se rechaza correctamente.
  if (n === 11 && digits.startsWith("1")) return digits.slice(1);
  if (n === 12 && digits.startsWith("52")) return digits.slice(2);
  // Prefijo nacional viejo para larga distancia.
  if (n === 12 && digits.startsWith("01")) return digits.slice(2);
  if (n === 13 && digits.startsWith("521")) return digits.slice(3);
  // "044" (local a móvil) y "045" (larga distancia a móvil), abolidos en 2019 pero
  // todavía impresos en playeras, lonas y agendas.
  if (n === 13 && (digits.startsWith("044") || digits.startsWith("045"))) return digits.slice(3);
  // Prefijo internacional marcado a mano en vez del "+".
  if (n === 14 && digits.startsWith("0052")) return digits.slice(4);
  if (n === 15 && digits.startsWith("00521")) return digits.slice(5);
  return null;
}

/**
 * Devuelve "+52XXXXXXXXXX" o null si la entrada no es un móvil/fijo mexicano
 * reconocible. Nunca lanza: se usa en cada tecleo del formulario.
 */
export function toE164Mx(input: string | null | undefined): string | null {
  if (!input) return null;
  const raw = input.trim();
  if (!raw) return null;

  // Un "+" explícito es una afirmación del usuario sobre el país: si no es +52 (ni el
  // "00" internacional, que se resuelve por longitud) no lo reinterpretamos como
  // mexicano. Aceptarlo silenciosamente crearía cuentas con números que no existen.
  if (raw.startsWith("+") && !raw.replace(/[^\d+]/g, "").startsWith("+52")) return null;

  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  const national = stripPrefixes(digits);
  if (!national || !NATIONAL.test(national)) return null;
  return `+52${national}`;
}

/** Atajo para habilitar/deshabilitar botones sin repetir la comparación con null. */
export function isValidMx(input: string | null | undefined): boolean {
  return toE164Mx(input) !== null;
}

/**
 * "+52 ••• ••• 4321" — para mostrar identidad sin exponer el número completo en
 * pantallas compartidas (el panel admin y el encabezado del dashboard).
 */
export function maskPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const digits = e164.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  if (last4.length < 4) return "";
  return `+52 ••• ••• ${last4}`;
}

/** "+52 55 1234 5678" — legible, para confirmar al usuario a qué número se envió. */
export function formatMx(e164: string | null | undefined): string {
  if (!e164 || !E164_MX.test(e164)) return e164 ?? "";
  const n = e164.slice(3);
  return `+52 ${n.slice(0, 2)} ${n.slice(2, 6)} ${n.slice(6)}`;
}
