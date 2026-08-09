import { useReducer } from "react";
import { m } from "framer-motion";
import { Check } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { isValidEmail, subscribeNewsletter, submitErrorMessage } from "@/lib/forms";
import { upcomingEvents } from "@/data/events";
import { EASE } from "@/lib/theme";

const perks = [
  "Apertura de inscripciones antes que nadie",
  "Resultados, rankings y noticias exclusivas",
];

/**
 * Las ciudades salen del calendario, no de una lista escrita a mano: la que
 * había aquí ofrecía Acapulco, Cancún y Tijuana —donde no hay carrera— y se
 * olvidaba de León. Si la temporada cambia, este `select` cambia con ella.
 */
const CITIES = [
  ...new Set(upcomingEvents.map((event) => event.name.replace("runluv® ", "").trim())),
  "Otro",
];

type State = {
  email: string;
  city: string;
  sent: boolean;
  sending: boolean;
  emailError: string | null;
  cityError: string | null;
  submitError: string | null;
};

type Action =
  | { type: "setEmail"; value: string }
  | { type: "setCity"; value: string }
  | { type: "invalid"; emailError: string | null; cityError: string | null }
  | { type: "sending" }
  | { type: "sent" }
  | { type: "failed"; message: string };

const initialState: State = {
  email: "",
  city: "",
  sent: false,
  sending: false,
  emailError: null,
  cityError: null,
  submitError: null,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "setEmail":
      return { ...state, email: action.value, emailError: null, submitError: null };
    case "setCity":
      return { ...state, city: action.value, cityError: null, submitError: null };
    case "invalid":
      return { ...state, emailError: action.emailError, cityError: action.cityError };
    case "sending":
      return { ...state, sending: true, submitError: null };
    case "sent":
      return { ...state, sending: false, sent: true };
    case "failed":
      return { ...state, sending: false, submitError: action.message };
  }
}

export function NewsletterSection() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { email, city, sent, sending, emailError, cityError, submitError } = state;

  // Antes esto guardaba en `localStorage`, disparaba un insert cuyo error moría
  // en un `console.warn` y declaraba éxito pasara lo que pasara. Ahora se espera
  // la respuesta: si la suscripción no se guardó, no se dice que se guardó.
  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;

    const emailProblem = isValidEmail(email) ? null : "Ingresa un correo electrónico válido.";
    const cityProblem = city ? null : "Selecciona tu ciudad.";
    if (emailProblem || cityProblem) {
      dispatch({ type: "invalid", emailError: emailProblem, cityError: cityProblem });
      document.getElementById(emailProblem ? "nl-email" : "nl-city")?.focus();
      return;
    }

    dispatch({ type: "sending" });
    try {
      await subscribeNewsletter({ email, city });
      dispatch({ type: "sent" });
    } catch (error) {
      dispatch({ type: "failed", message: submitErrorMessage(error) });
    }
  }

  return (
    <section
      style={{
        background: "var(--color-rl-surface-subtle)",
        backgroundImage:
          "repeating-linear-gradient(0deg, transparent, transparent 3px, color-mix(in srgb, var(--color-white) 1.8%, transparent) 3px, color-mix(in srgb, var(--color-white) 1.8%, transparent) 4px)",
        borderTop: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)",
      }}
    >
      <div className="mx-auto max-w-7xl px-6 py-20 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Left */}
          <m.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-white/60 mb-3">
              Newsletter
            </p>
            <h2
              className="text-[clamp(2rem,5vw,3.5rem)] font-normal leading-none text-white uppercase mb-8 text-balance"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              SUSCRÍBETE AL{" "}
              <span
                style={{
                  background: "var(--color-rl-text-primary)",
                  color: "var(--color-rl-surface-canvas)",
                  padding: "0 8px",
                  display: "inline-block",
                }}
              >
                RUNLUV®
              </span>{" "}
              NEWSLETTER
            </h2>

            <ul className="flex flex-col gap-3">
              {perks.map((p) => (
                <li key={p} className="flex items-center gap-3">
                  <span
                    className="flex items-center justify-center w-5 h-5 shrink-0"
                    style={{ background: "var(--color-rl-text-primary)" }}
                  >
                    <Check className="h-3 w-3 text-rl-surface-canvas" aria-hidden="true" />
                  </span>
                  <span className="text-sm text-white/70">{p}</span>
                </li>
              ))}
            </ul>
          </m.div>

          {/* Right — form */}
          <m.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
          >
            {sent ? (
              <output aria-live="polite" className="flex flex-col items-start gap-4">
                <span
                  className="flex items-center justify-center w-12 h-12"
                  style={{ background: "var(--color-rl-text-primary)" }}
                >
                  <Check className="h-6 w-6 text-rl-surface-canvas" aria-hidden="true" />
                </span>
                <p
                  className="text-3xl font-normal text-white uppercase"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  ¡Listo! Bienvenido a la familia runluv®
                </p>
                <p className="text-sm text-white/70 text-pretty">
                  Recibirás noticias de eventos en{" "}
                  <span className="font-semibold text-white">{city}</span> y todo México.
                </p>
              </output>
            ) : (
              <form
                onSubmit={(e) => void handleSubmit(e)}
                noValidate
                className="flex flex-col gap-3"
              >
                {/* Email */}
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nl-email"
                    className="text-xs font-bold uppercase tracking-widest text-white/60"
                  >
                    Correo electrónico *
                  </label>
                  <input
                    id="nl-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    aria-required="true"
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={emailError ? "nl-email-error" : undefined}
                    onChange={(e) => dispatch({ type: "setEmail", value: e.target.value })}
                    placeholder="tu@correo.com"
                    className={`h-12 px-4 text-sm text-rl-text-primary placeholder:text-rl-text-muted outline-none w-full border ${
                      emailError ? "border-2 border-rl-danger" : "border-rl-border-subtle"
                    }`}
                    style={{ background: "var(--color-rl-surface-raised)" }}
                  />
                  {emailError && (
                    <p id="nl-email-error" role="alert" className="text-xs text-rl-danger">
                      {emailError}
                    </p>
                  )}
                </div>

                {/* City */}
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nl-city"
                    className="text-xs font-bold uppercase tracking-widest text-white/60"
                  >
                    Tu ciudad *
                  </label>
                  <div className="relative">
                    <select
                      id="nl-city"
                      value={city}
                      aria-required="true"
                      aria-invalid={cityError ? true : undefined}
                      aria-describedby={cityError ? "nl-city-error" : undefined}
                      onChange={(e) => dispatch({ type: "setCity", value: e.target.value })}
                      className={`h-12 w-full appearance-none px-4 pr-10 text-sm outline-none border ${
                        cityError ? "border-2 border-rl-danger" : "border-rl-border-subtle"
                      }`}
                      style={{
                        background: "var(--color-rl-surface-raised)",
                        color: city ? "var(--color-rl-text-primary)" : "var(--color-rl-text-muted)",
                      }}
                    >
                      <option value="" disabled>
                        Selecciona tu ciudad
                      </option>
                      {CITIES.map((c) => (
                        <option key={c} value={c} style={{ color: "var(--color-rl-text-primary)" }}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <svg
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 5l5 5 5-5"
                        stroke="var(--color-rl-text-primary)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  {cityError && (
                    <p id="nl-city-error" role="alert" className="text-xs text-rl-danger">
                      {cityError}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={sending}
                  aria-busy={sending || undefined}
                  className="mt-1 h-12 w-full px-8 text-sm font-bold uppercase tracking-widest text-rl-surface-canvas bg-rl-text-primary hover:bg-rl-text-primary/85 transition-[background-color] duration-150 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50"
                >
                  {sending ? "Enviando…" : "Suscribirme"}
                </button>

                {submitError && (
                  <p role="alert" className="text-xs font-medium text-rl-danger">
                    {submitError}
                  </p>
                )}

                <p className="text-xs text-white/60 text-pretty">
                  Al suscribirte aceptas nuestra{" "}
                  <Link
                    to="/privacidad"
                    className="underline underline-offset-2 hover:text-white transition-colors duration-150"
                  >
                    política de privacidad
                  </Link>
                  . Sin spam, solo lo que importa.
                </p>
              </form>
            )}
          </m.div>
        </div>
      </div>
    </section>
  );
}
