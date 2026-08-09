import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  Loader2,
  MailCheck,
  Phone,
  MessageCircle,
  KeyRound,
} from "lucide-react";
import {
  signInWithPassword,
  signUpWithPassword,
  signInWithGoogle,
  getSession,
  getAuthProviders,
  sendPhoneOtp,
  verifyPhoneOtp,
  phoneAuthErrorMessage,
  OTP_CHANNEL,
  OTP_RESEND_SECONDS,
} from "@/lib/auth";
import { formatMx, isValidMx } from "@/lib/phone";
import { EASE } from "@/lib/theme";
import { Button } from "@/components/ui/Button";
import { PageLink } from "@/components/ui/PageLink";

type Mode = "signin" | "signup";
/** Método de acceso elegido. Google no es pestaña: vive debajo, como atajo. */
type Method = "phone" | "email";

const CHANNEL_LABEL = OTP_CHANNEL === "whatsapp" ? "WhatsApp" : "SMS";

/** Orden de las pestañas; también es el orden que recorren las flechas. */
const METHOD_TABS = ["phone", "email"] as const;
const tabDomId = (m: Method) => `auth-method-tab-${m}`;
const METHOD_PANEL_ID = "auth-method-panel";

const inputCls =
  "w-full border border-white/20 bg-white/[0.04] py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-white/60 transition-[border-color] duration-150 focus:border-rl-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink";
const labelCls = "text-xs font-bold uppercase tracking-widest text-white/70";

/** Traduce los errores de Supabase (en inglés) a algo legible en español. */
function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/Invalid login credentials/i.test(msg)) return "Correo o contraseña incorrectos.";
  if (/Email not confirmed/i.test(msg))
    return "Confirma tu correo antes de entrar. Revisa tu bandeja.";
  // Supabase rechaza dominios sin registros MX (ej. example.com o dominios inexistentes).
  if (/Email address .* is invalid|email_address_invalid/i.test(msg))
    return "Ese correo no parece válido. Usa una dirección real que puedas revisar.";
  if (/User already registered/i.test(msg)) return "Ese correo ya tiene cuenta. Inicia sesión.";
  if (/Password should be at least/i.test(msg))
    return "La contraseña debe tener al menos 6 caracteres.";
  if (/rate limit|too many/i.test(msg)) return "Demasiados intentos. Espera un momento.";
  return msg;
}

function LoginPage() {
  const navigate = useNavigate();
  const { redirect: redirectTo } = Route.useSearch();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  // null = todavía no sabemos si el proyecto tiene proveedor de teléfono. Mientras
  // sea null no se pinta ningún formulario: es preferible medio segundo de vacío a
  // que la pantalla se reacomode bajo el dedo del usuario.
  const [phoneEnabled, setPhoneEnabled] = useState<boolean | null>(null);
  // Google también puede estar apagado en el proyecto. Pintar un botón que al pulsarlo
  // devuelve un error del proveedor es peor que no ofrecerlo.
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [method, setMethod] = useState<Method>("email");
  const [phone, setPhone] = useState("");
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const codeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    void getAuthProviders().then(({ phone: enabled, google }) => {
      if (cancelled) return;
      setPhoneEnabled(enabled);
      setGoogleEnabled(google);
      // El usuario pidió entrar "con el puro número": si el método existe, es el
      // camino por defecto. Correo y Google siguen a un clic de distancia.
      if (enabled) setMethod("phone");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Cuenta regresiva del reenvío. Refleja el límite real de GoTrue (un OTP por número
  // cada 60 s): sin ella el usuario toca "reenviar" y solo cosecha errores.
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const goHome = (role: "admin" | "runner") => {
    // Volver a donde estaba (típicamente el checkout con su carrito en la query
    // string) en vez de mandarlo siempre al panel y hacerle perder la compra.
    if (redirectTo) return navigate({ href: redirectTo });
    // react-doctor-disable-next-line react-doctor/tanstack-start-no-navigate-in-render -- only invoked from async event handlers, never during render
    return navigate({ to: role === "admin" ? "/admin" : "/dashboard" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.includes("@")) return setError("Ingresa un correo válido.");
    if (password.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    if (mode === "signup" && !name.trim()) return setError("Ingresa tu nombre.");

    setBusy(true);
    try {
      if (mode === "signin") {
        const session = await signInWithPassword(email, password);
        await goHome(session.role);
      } else {
        const { session, needsConfirmation } = await signUpWithPassword(email, password, name);
        // Con confirmación de correo activada no hay sesión todavía: hay que avisar,
        // no redirigir a un panel al que aún no puede entrar.
        if (needsConfirmation || !session) setConfirmSent(true);
        else await goHome(session.role);
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Ingresa tu nombre.");
    if (!isValidMx(phone)) return setError("Revisa el número: son 10 dígitos con lada.");

    setBusy(true);
    try {
      const e164 = await sendPhoneOtp(phone, name);
      setOtpSentTo(e164);
      setCode("");
      setCooldown(OTP_RESEND_SECONDS);
      // El foco al campo de 6 dígitos evita el tap extra justo cuando el usuario
      // vuelve de leer el mensaje en otra app.
      setTimeout(() => codeInputRef.current?.focus(), 50);
    } catch (err) {
      setError(phoneAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !otpSentTo) return;
    setError("");
    setBusy(true);
    try {
      await sendPhoneOtp(otpSentTo, name);
      setCooldown(OTP_RESEND_SECONDS);
    } catch (err) {
      setError(phoneAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!otpSentTo) return;
    if (code.trim().length < 6) return setError("El código tiene 6 dígitos.");

    setBusy(true);
    try {
      const session = await verifyPhoneOtp(otpSentTo, code);
      await goHome(session.role);
    } catch (err) {
      setError(phoneAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setBusy(true);
    try {
      // Redirige fuera del sitio; no hay nada que hacer después de esta llamada.
      await signInWithGoogle();
    } catch (err) {
      setError(friendlyError(err));
      // react-doctor-disable-next-line react-doctor/no-loading-flag-reset-outside-finally -- on success the browser redirects away, so there's nothing to reset
      setBusy(false);
    }
  };

  const switchMethod = (next: Method) => {
    setMethod(next);
    setError("");
    setOtpSentTo(null);
    setCode("");
  };

  /** Navegación por flechas del patrón tabs de APG (activación automática). */
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number | undefined> = {
      ArrowRight: METHOD_TABS.indexOf(method as (typeof METHOD_TABS)[number]) + 1,
      ArrowLeft: METHOD_TABS.indexOf(method as (typeof METHOD_TABS)[number]) - 1,
      Home: 0,
      End: METHOD_TABS.length - 1,
    };
    const raw = keys[e.key];
    if (raw === undefined) return;
    e.preventDefault();
    const next = METHOD_TABS[(raw + METHOD_TABS.length) % METHOD_TABS.length];
    switchMethod(next);
    document.getElementById(tabDomId(next))?.focus();
  };

  const errorNode = error ? (
    <p role="alert" className="text-xs text-rl-danger">
      {error}
    </p>
  ) : null;

  return (
    <section
      className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-6 py-24"
      style={{
        background:
          "linear-gradient(160deg, var(--color-rl-surface-canvas) 0%, var(--color-rl-surface-subtle) 45%, var(--color-rl-surface-overlay) 100%)",
      }}
    >
      <div
        aria-hidden="true"
        className="animate-blob pointer-events-none absolute -left-40 top-1/4 h-[32rem] w-[32rem] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(212,255,0,0.08), transparent 70%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent, transparent 119px, color-mix(in srgb, var(--color-white) 3%, transparent) 119px, color-mix(in srgb, var(--color-white) 3%, transparent) 120px)",
        }}
      />

      <m.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="relative z-10 w-full max-w-md"
      >
        {confirmSent ? (
          <div className="flex flex-col items-center gap-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-rl-accent text-black">
              <MailCheck size={38} strokeWidth={2.5} aria-hidden="true" />
            </div>
            <h1
              className="text-[clamp(2.2rem,7vw,3.2rem)] leading-[0.9] uppercase tracking-tight text-white"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Confirma tu correo
            </h1>
            <p className="text-sm text-white/70">
              Enviamos un enlace a <span className="font-semibold text-white">{email}</span>. Ábrelo
              para activar tu cuenta y poder entrar.
            </p>
            <button
              type="button"
              onClick={() => {
                setConfirmSent(false);
                setMode("signin");
              }}
              className="text-xs font-bold uppercase tracking-widest text-white/60 underline transition-colors hover:text-white"
            >
              Volver a iniciar sesión
            </button>
          </div>
        ) : (
          <>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-rl-accent-ink">
              Área de corredores
            </p>
            <h1
              className="text-[clamp(2.6rem,9vw,4rem)] leading-[0.9] tracking-tight text-white uppercase"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              {method === "phone" ? (
                <>
                  Entra con tu <span className="text-rl-accent-ink">número</span>
                </>
              ) : mode === "signin" ? (
                <>
                  Inicia <span className="text-rl-accent-ink">sesión</span>
                </>
              ) : (
                <>
                  Crea tu <span className="text-rl-accent-ink">cuenta</span>
                </>
              )}
            </h1>
            <p className="mt-3 text-sm text-white/70">
              {method === "phone"
                ? `Solo tu nombre y tu teléfono. Te mandamos un código por ${CHANNEL_LABEL} y listo: no hay contraseña que recordar.`
                : mode === "signin"
                  ? "Accede a tu panel para ver tus inscripciones, resultados y tu siguiente desafío."
                  : "Regístrate para guardar tus inscripciones y seguir tu pasaporte de circuitos."}
            </p>

            {/* El formulario de correo se pinta SIEMPRE, desde el servidor. Antes todo
                el bloque esperaba a que resolviera la detección del proveedor por red, y
                eso dejaba /auth/login sin un solo <form> en el HTML: si la petición
                colgaba o el JS no cargaba, no había forma de entrar ni por correo. La
                pestaña de teléfono aparece cuando la detección confirma que sí hay
                proveedor; mientras tanto, simplemente no está. */}
            {phoneEnabled === true && (
              <div
                role="tablist"
                aria-label="Método de acceso"
                className="mt-8 grid grid-cols-2 gap-2 border border-white/15 p-1"
              >
                {(
                  [
                    ["phone", "Teléfono", Phone],
                    ["email", "Correo", Mail],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    id={tabDomId(id)}
                    type="button"
                    role="tab"
                    aria-selected={method === id}
                    aria-controls={METHOD_PANEL_ID}
                    // Foco itinerante: el grupo entero es una sola parada de Tab
                    // y las flechas mueven dentro, como manda el patrón APG.
                    tabIndex={method === id ? 0 : -1}
                    onClick={() => switchMethod(id)}
                    onKeyDown={handleTabKeyDown}
                    className={
                      "inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors duration-150 " +
                      (method === id ? "bg-rl-accent text-black" : "text-white/70 hover:text-white")
                    }
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div
              id={METHOD_PANEL_ID}
              // Sin pestañas visibles no hay tabpanel que anunciar: el contenedor
              // vuelve a ser un div cualquiera.
              role={phoneEnabled === true ? "tabpanel" : undefined}
              aria-labelledby={phoneEnabled === true ? tabDomId(method) : undefined}
              tabIndex={-1}
              className="min-h-[26rem] outline-none"
            >
              {
                <>
                  {method === "phone" && phoneEnabled === true ? (
                    otpSentTo === null ? (
                      <form onSubmit={handleSendCode} className="mt-8 flex flex-col gap-4">
                        <label className="flex flex-col gap-2">
                          <span className={labelCls}>Nombre</span>
                          <div className="relative">
                            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                            <input
                              type="text"
                              autoComplete="name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Nombre y apellido"
                              className={inputCls}
                            />
                          </div>
                        </label>

                        <label className="flex flex-col gap-2">
                          <span className={labelCls}>Teléfono</span>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-white/70">
                              +52
                            </span>
                            <input
                              type="tel"
                              inputMode="tel"
                              autoComplete="tel-national"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="55 1234 5678"
                              className={inputCls + " pl-16"}
                            />
                          </div>
                          {/* Instrucción de formato, no decoración: se lee. */}
                          <span className="text-xs text-white/70">
                            10 dígitos con lada. Ahí te llega el código.
                          </span>
                        </label>

                        {errorNode}

                        <Button
                          type="submit"
                          disabled={busy}
                          variant="accent"
                          size="lg"
                          className="mt-2 w-full text-sm"
                        >
                          {busy ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{" "}
                              Enviando…
                            </>
                          ) : (
                            <>
                              Enviarme el código
                              <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            </>
                          )}
                        </Button>
                      </form>
                    ) : (
                      <form onSubmit={handleVerify} className="mt-8 flex flex-col gap-4">
                        <p className="text-sm text-white/70">
                          Código enviado por {CHANNEL_LABEL} a{" "}
                          <span className="font-semibold text-white">{formatMx(otpSentTo)}</span>.
                        </p>

                        <label className="flex flex-col gap-2">
                          <span className={labelCls}>Código de 6 dígitos</span>
                          <div className="relative">
                            <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                            <input
                              ref={codeInputRef}
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              maxLength={6}
                              value={code}
                              // Solo dígitos: pegar el mensaje completo del SMS es
                              // lo que la gente hace, y así no se rompe.
                              onChange={(e) =>
                                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                              }
                              placeholder="123456"
                              className={inputCls + " tracking-[0.5em]"}
                            />
                          </div>
                        </label>

                        {errorNode}

                        <Button
                          type="submit"
                          disabled={busy || code.length < 6}
                          variant="accent"
                          size="lg"
                          className="mt-2 w-full text-sm"
                        >
                          {busy ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{" "}
                              Verificando…
                            </>
                          ) : (
                            <>
                              Entrar
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </>
                          )}
                        </Button>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
                          <button
                            type="button"
                            onClick={() => void handleResend()}
                            disabled={cooldown > 0 || busy}
                            className="underline transition-colors hover:text-white disabled:no-underline disabled:opacity-60"
                          >
                            {cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar código"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOtpSentTo(null);
                              setCode("");
                              setError("");
                            }}
                            className="underline transition-colors hover:text-white"
                          >
                            Cambiar número
                          </button>
                        </div>
                      </form>
                    )
                  ) : (
                    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
                      {mode === "signup" && (
                        <label className="flex flex-col gap-2">
                          <span className={labelCls}>Nombre</span>
                          <div className="relative">
                            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                            <input
                              type="text"
                              autoComplete="name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Nombre y apellido"
                              className={inputCls}
                            />
                          </div>
                        </label>
                      )}

                      <label className="flex flex-col gap-2">
                        <span className={labelCls}>Correo</span>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                          <input
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="tu@correo.com"
                            className={inputCls}
                          />
                        </div>
                      </label>

                      <label className="flex flex-col gap-2">
                        <span className={labelCls}>Contraseña</span>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                          <input
                            type="password"
                            autoComplete={mode === "signin" ? "current-password" : "new-password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className={inputCls}
                          />
                        </div>
                      </label>

                      {errorNode}

                      <Button
                        type="submit"
                        disabled={busy}
                        variant="accent"
                        size="lg"
                        className="mt-2 w-full text-sm"
                      >
                        {busy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Un
                            momento…
                          </>
                        ) : (
                          <>
                            {mode === "signin" ? "Entrar" : "Crear cuenta"}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </>
              }
            </div>

            {googleEnabled && (
              <>
                {/* Divider */}
                <div className="my-6 flex items-center gap-4" aria-hidden="true">
                  <span className="h-px flex-1 bg-white/10" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    o
                  </span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>

                {/* Google sign-in */}
                <Button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy}
                  variant="primary"
                  size="lg"
                  className="w-full gap-3 text-sm"
                >
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  Continuar con Google
                </Button>
              </>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
              {method === "phone" ? (
                <span>
                  Con el teléfono no hay cuenta que crear: si es tu primera vez, se crea sola.
                </span>
              ) : mode === "signin" ? (
                <span>
                  ¿Sin cuenta?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setError("");
                    }}
                    className="underline transition-colors hover:text-white"
                  >
                    Crea una
                  </button>
                </span>
              ) : (
                <span>
                  ¿Ya tienes cuenta?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signin");
                      setError("");
                    }}
                    className="underline transition-colors hover:text-white"
                  >
                    Inicia sesión
                  </button>
                </span>
              )}
              <PageLink to="/eventos" className="underline transition-colors hover:text-white">
                Ver eventos
              </PageLink>
            </div>
          </>
        )}
      </m.div>
    </section>
  );
}

interface LoginSearch {
  /** Ruta interna a la que volver tras entrar. Solo relativa: ver validateSearch. */
  redirect?: string;
}

export const Route = createFileRoute("/auth/login")({
  // Solo se acepta una ruta interna. Un destino absoluto ("https://…") o iniciado en
  // "//" convertiría este parámetro en un open redirect: la víctima ve el dominio
  // real, entra, y termina en un sitio ajeno con la sesión recién creada.
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    const raw = typeof search.redirect === "string" ? search.redirect : "";
    // Lista blanca, no lista negra: se exige "/" seguido de un carácter de ruta
    // normal. Comprobar solo que no empiece en "//" deja pasar "/\\evil.com" y
    // "/%09/evil.com", que el navegador normaliza a "//evil.com" al parsearlos y
    // acaban siendo un destino externo.
    return /^\/(?![/\\])[\w\-./?=&%#]*$/.test(raw) ? { redirect: raw } : {};
  },
  // Con SSR a propósito: es una página pública y barata de renderizar. En el
  // servidor getSession() devuelve null (no hay localStorage) y no redirige; el
  // mismo beforeLoad vuelve a correr en el cliente al hidratar, y ahí sí redirige
  // a quien ya tenga sesión. Marcarla ssr:false solo haría que el servidor mandara
  // un placeholder vacío, provocando mismatch al hidratar tras un redirect.
  beforeLoad: async ({ search }) => {
    const session = await getSession();
    if (!session) return;
    if (search.redirect) throw redirect({ href: search.redirect });
    throw redirect({ to: session.role === "admin" ? "/admin" : "/dashboard" });
  },
  head: () => ({
    meta: [{ title: "Iniciar sesión | runluv®" }],
  }),
  component: LoginPage,
});
