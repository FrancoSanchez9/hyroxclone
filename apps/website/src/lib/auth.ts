// Auth real sobre Supabase. Reemplaza la sesión mock de localStorage.
//
// El rol vive en app_metadata.role — lo firma el servidor dentro del JWT, así que
// el navegador no puede falsificarlo. IMPORTANTE: isAdmin() aquí es SOLO para
// decidir qué UI pintar. La barrera real es el RLS de la base de datos
// (public.is_admin() lee el mismo claim del JWT verificado). Alguien que manipule
// su localStorage puede ver el cascarón del panel admin, pero cada query fallará.
//
// getSession() lee la sesión cacheada sin revalidar la firma contra el servidor;
// es rápido y suficiente para gating de UI. No lo uses para autorizar nada
// sensible — para eso está el RLS.

import { useEffect, useState } from "react";
import type { Session as SupabaseSession } from "@supabase/supabase-js";
import { getSupabase, getSupabaseConfig } from "./supabase";
import { cachedRead } from "./ttl-cache";
import { maskPhone, toE164Mx } from "./phone";

export type Role = "admin" | "runner";

export interface Session {
  userId: string;
  /**
   * Null a propósito: desde que se puede entrar con teléfono, hay sesiones legítimas
   * sin correo. Quien lo consuma debe tratar la ausencia, no asumir cadena vacía.
   */
  email: string | null;
  /** E.164 canónico ("+52XXXXXXXXXX") cuando la cuenta se verificó por teléfono. */
  phone: string | null;
  name: string;
  role: Role;
}

/** Falta configurar .env — el sitio compila pero no hay auth. */
class AuthUnavailableError extends Error {
  constructor() {
    super("Supabase no está configurado. Copia .env.example a .env y agrega tus keys.");
    this.name = "AuthUnavailableError";
  }
}

/**
 * Orden deliberado: lo que el usuario escribió, luego la parte local del correo, luego
 * el teléfono enmascarado, y solo al final el genérico. Antes derivaba SIEMPRE del
 * correo, así que una cuenta de puro teléfono se llamaba "" y la UI quedaba en blanco.
 */
function displayName(
  email: string | null,
  phone: string | null,
  meta: Record<string, unknown> | undefined,
): string {
  const fromMeta = (meta?.name ?? meta?.full_name) as string | undefined;
  if (fromMeta?.trim()) return fromMeta.trim();
  const local = email
    ?.split("@")[0]
    ?.replace(/[._-]+/g, " ")
    .trim();
  if (local) return local;
  const masked = maskPhone(phone);
  if (masked) return masked;
  return "Corredor";
}

function toSession(sb: SupabaseSession | null): Session | null {
  const user = sb?.user;
  if (!user) return null;
  const email = user.email?.trim() || null;
  // Supabase guarda el teléfono sin "+"; lo devolvemos canónico para que comparar
  // contra lo que teclea el usuario no dependa del formato.
  const phone = user.phone?.trim() ? toE164Mx(user.phone) : null;
  return {
    userId: user.id,
    email,
    phone,
    name: displayName(email, phone, user.user_metadata),
    role: user.app_metadata?.role === "admin" ? "admin" : "runner",
  };
}

export async function getSession(): Promise<Session | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return toSession(data.session);
}

export async function isAuthenticated(): Promise<boolean> {
  return (await getSession()) !== null;
}

export async function isAdmin(): Promise<boolean> {
  return (await getSession())?.role === "admin";
}

export async function signInWithPassword(email: string, password: string): Promise<Session> {
  const supabase = await getSupabase();
  if (!supabase) throw new AuthUnavailableError();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const session = toSession(data.session);
  if (!session) throw new Error("No se pudo iniciar sesión.");
  return session;
}

/**
 * Crea la cuenta. Si el proyecto tiene confirmación de correo activada (default en
 * Supabase), `data.session` viene null y el usuario debe confirmar antes de entrar
 * — por eso devolvemos `needsConfirmation` en vez de asumir que ya hay sesión.
 */
export async function signUpWithPassword(
  email: string,
  password: string,
  name: string,
): Promise<{ session: Session | null; needsConfirmation: boolean }> {
  const supabase = await getSupabase();
  if (!supabase) throw new AuthUnavailableError();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw error;
  return { session: toSession(data.session), needsConfirmation: data.session === null };
}

/** Redirige a Google; la sesión se resuelve al volver en /auth/callback. */
export async function signInWithGoogle(): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase) throw new AuthUnavailableError();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Acceso por teléfono con código de un solo uso (OTP)
// ---------------------------------------------------------------------------
//
// El código lo genera, guarda hasheado, expira y limita GoTrue (Supabase Auth). Aquí
// no se genera ni se compara ningún código: un OTP casero sin rate limit es fuerza
// bruta sobre seis dígitos, y no se escribe criptografía propia para esto.
//
// El canal sale de la env var, no del código: hoy arranca en "sms" porque es lo que
// se puede encender el mismo día, y pasa a "whatsapp" cambiando una variable el día
// que Meta apruebe el sender. Toda la pantalla es idéntica en ambos casos.
const CHANNEL_ENV = (import.meta.env.VITE_OTP_CHANNEL as string | undefined)?.trim();
export const OTP_CHANNEL: "sms" | "whatsapp" = CHANNEL_ENV === "whatsapp" ? "whatsapp" : "sms";

/** Segundos que GoTrue exige entre dos envíos al MISMO número. La UI lo refleja. */
export const OTP_RESEND_SECONDS = 60;

/** El número ya venía normalizado desde la UI, pero nunca confiamos en eso. */
function requirePhone(input: string): string {
  const e164 = toE164Mx(input);
  if (!e164) throw new Error("phone_invalid_local");
  return e164;
}

export interface AuthProviders {
  phone: boolean;
  google: boolean;
}

/**
 * Qué métodos de acceso están realmente encendidos en el proyecto.
 *
 * Una sola lectura para los dos: son el mismo endpoint y así la pantalla no hace
 * dos viajes para pintar dos botones.
 *
 * `external.phone` y `external.google` son las señales fiables. `sms_provider` NO
 * sirve: GoTrue lo devuelve como "twilio" siempre, por ser el valor por defecto del
 * campo, aunque el proveedor esté apagado — verificado contra el proyecto real, que
 * responde sms_provider:"twilio" junto a external.phone:false.
 */
export async function getAuthProviders(): Promise<AuthProviders> {
  const config = getSupabaseConfig();
  if (!config) return { phone: false, google: false };

  return cachedRead("auth:providers", 5 * 60_000, async () => {
    try {
      const res = await fetch(`${config.url}/auth/v1/settings`, {
        headers: { apikey: config.key },
      });
      if (!res.ok) return { phone: false, google: false };
      const body = (await res.json()) as { external?: Record<string, boolean> };
      return {
        phone: body.external?.phone === true,
        google: body.external?.google === true,
      };
    } catch {
      // Falla cerrado: es preferible no ofrecer un método a pintar un botón que al
      // pulsarlo devuelve un error que el usuario no puede resolver. El acceso por
      // correo no depende de esto y se pinta siempre.
      return { phone: false, google: false };
    }
  });
}

/**
 * Se le pregunta al servidor en vez de adivinarlo con una env var: quien enciende el
 * proveedor es el dashboard de Supabase, no un deploy del front.
 */
export async function isPhoneOtpEnabled(): Promise<boolean> {
  return (await getAuthProviders()).phone;
}

/**
 * Manda el código. `shouldCreateUser: true` porque el alta y el acceso son el mismo
 * gesto: el corredor da nombre y teléfono, y si no existe se le crea la cuenta. El
 * nombre viaja en `data` para que quede en user_metadata desde el primer momento —
 * NO es un factor de autenticación, el único factor es el código.
 */
export async function sendPhoneOtp(phone: string, name?: string): Promise<string> {
  const supabase = await getSupabase();
  if (!supabase) throw new AuthUnavailableError();
  const e164 = requirePhone(phone);
  const trimmed = name?.trim();
  const { error } = await supabase.auth.signInWithOtp({
    phone: e164,
    options: {
      channel: OTP_CHANNEL,
      shouldCreateUser: true,
      ...(trimmed ? { data: { name: trimmed } } : {}),
    },
  });
  if (error) throw error;
  return e164;
}

/** Canjea los 6 dígitos por una sesión. El tipo es "sms" también en canal WhatsApp. */
export async function verifyPhoneOtp(phone: string, token: string): Promise<Session> {
  const supabase = await getSupabase();
  if (!supabase) throw new AuthUnavailableError();
  const e164 = requirePhone(phone);
  const { data, error } = await supabase.auth.verifyOtp({
    phone: e164,
    token: token.trim(),
    type: "sms",
  });
  if (error) throw error;
  const session = toSession(data.session);
  if (!session) throw new Error("No se pudo iniciar sesión.");
  return session;
}

/**
 * Agrega un teléfono a una cuenta que YA tiene sesión (correo o Google). Es la única
 * vía segura de vinculación: `signInWithOtp({ phone })` crearía un usuario NUEVO, y
 * vincular en silencio a partir de un número tecleado permitiría heredar la cuenta de
 * otro. Requiere sesión activa, y se confirma con verifyPhoneOtpChange().
 */
/**
 * NO USAR todavía. `verifyOtp` con type "phone_change" resuelve contra
 * `auth.users.phone_change`, una columna SIN restricción de unicidad: dos intentos
 * de vinculación abandonados con el mismo número pueden terminar asignándolo a la
 * cuenta equivocada. Queda escrito porque es la base del flujo "agrega tu teléfono"
 * del panel, pero no se conecta a ninguna pantalla hasta acotar ese caso.
 */
export async function startPhoneLink(phone: string): Promise<string> {
  const supabase = await getSupabase();
  if (!supabase) throw new AuthUnavailableError();
  const e164 = requirePhone(phone);
  const { error } = await supabase.auth.updateUser({ phone: e164 });
  if (error) throw error;
  return e164;
}

/** NO USAR todavía — ver la nota de startPhoneLink(). */
export async function verifyPhoneLink(phone: string, token: string): Promise<Session> {
  const supabase = await getSupabase();
  if (!supabase) throw new AuthUnavailableError();
  const e164 = requirePhone(phone);
  const { data, error } = await supabase.auth.verifyOtp({
    phone: e164,
    token: token.trim(),
    type: "phone_change",
  });
  if (error) throw error;
  const session = toSession(data.session ?? null);
  if (!session) throw new Error("No se pudo confirmar el teléfono.");
  return session;
}

/**
 * Los mensajes de GoTrue vienen en inglés y algunos son crípticos ("Signups not
 * allowed for otp"). Se traducen en un solo lugar para que la pantalla de acceso y el
 * checkout digan exactamente lo mismo ante el mismo fallo.
 */
export function phoneAuthErrorMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg === "phone_invalid_local") return "Revisa el número: son 10 dígitos con lada.";
  if (/Token has expired or is invalid|otp_expired|invalid_otp|Invalid token/i.test(msg))
    return "El código no es correcto o ya venció. Pide uno nuevo.";
  if (/Invalid phone|phone.*invalid|E\.164/i.test(msg))
    return "Ese número no parece válido. Escríbelo con lada, sin espacios.";
  if (/For security purposes|only request this after|too many|rate limit/i.test(msg))
    return `Espera ${OTP_RESEND_SECONDS} segundos antes de pedir otro código.`;
  if (/Signups not allowed|Phone.*not.*enabled|unsupported_phone|sms.*provider/i.test(msg))
    return "El acceso por teléfono no está disponible ahora. Entra con tu correo.";
  if (/already been registered|already exists/i.test(msg))
    return "Ese número ya está en otra cuenta.";
  return msg;
}

export async function signOut(): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase) return;
  await supabase.auth.signOut();
}

/** Alias — las rutas ya llamaban `logout()`. */
export const logout = signOut;

/**
 * Hook de sesión. `onAuthStateChange` emite INITIAL_SESSION al suscribirse, así que
 * no hace falta un getSession() extra: el primer evento resuelve el estado inicial.
 */
export function useSession(): { session: Session | null; loading: boolean } {
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({
    session: null,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void getSupabase()
      .then((supabase) => {
        if (cancelled) return;
        if (!supabase) {
          setState({ session: null, loading: false });
          return;
        }

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, sb) => {
          if (!cancelled) setState({ session: toSession(sb), loading: false });
        });
        unsubscribe = () => subscription.unsubscribe();
      })
      .catch(() => {
        if (!cancelled) setState({ session: null, loading: false });
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  return state;
}
