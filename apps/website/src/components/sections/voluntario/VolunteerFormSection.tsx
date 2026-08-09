import { useCallback, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Check, ChevronDown, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import {
  firstFieldError,
  submitErrorMessage,
  submitVolunteerApplication,
  validateEmail,
  validateName,
  validatePhone,
  validateRequired,
} from "@/lib/forms";
import { type RunluvEvent } from "@/data/events";

const eventMonth = new Intl.DateTimeFormat("es-MX", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const labelClass = "mb-2 block text-xs font-bold uppercase tracking-[0.18em] text-white/70";
const inputClass =
  "min-h-12 w-full border bg-white/[0.04] px-4 text-sm text-white outline-none transition-[background-color,border-color] duration-160 placeholder:text-rl-text-muted hover:border-white/40 focus:border-rl-accent-ink focus:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink";
const okBorder = "border-rl-border-strong";
const errBorder = "border-rl-danger";

/** Orden visual de los campos: define a cuál se manda el foco al fallar. */
const FIELD_ORDER = ["nombre", "email", "telefono", "ciudad"] as const;

/**
 * Un error solo se muestra cuando la persona ya tocó el campo (o intentó
 * enviar, que marca todos como tocados).
 */
function fieldError(meta: { isTouched: boolean; errors: readonly unknown[] }): string | undefined {
  return meta.isTouched ? firstFieldError(meta.errors) : undefined;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-xs font-medium text-rl-danger">
      {message}
    </p>
  );
}

export function VolunteerFormSection({ events }: { events: RunluvEvent[] }) {
  const [submitted, setSubmitted] = useState<{ nombre: string; email: string } | null>(null);

  // Antes el formulario se blanqueaba en silencio tras un toast: si el toast se
  // perdía (otra pestaña, lector de pantalla, tiempo agotado), la persona veía
  // un formulario vacío sin saber si su solicitud existía.
  const focusSuccess = useCallback((node: HTMLDivElement | null) => {
    node?.focus();
  }, []);

  const form = useForm({
    defaultValues: {
      nombre: "",
      email: "",
      telefono: "",
      ciudad: "",
      experiencia: "",
    },
    // Antes esto abría un `mailto:`, que se pierde si el visitante no tiene
    // cliente de correo o cierra la ventana sin enviar. Ahora queda registrado.
    onSubmit: async ({ value }) => {
      try {
        await submitVolunteerApplication({
          name: value.nombre,
          email: value.email,
          phone: value.telefono,
          eventId: value.ciudad,
          experience: value.experiencia,
        });
        setSubmitted({ nombre: value.nombre.trim(), email: value.email.trim() });
        toast.success("¡Solicitud enviada!", {
          description: "Te contactaremos para confirmar tu participación.",
        });
      } catch (error) {
        toast.error("No se pudo enviar", { description: submitErrorMessage(error) });
      }
    },
    onSubmitInvalid: ({ formApi }) => {
      const first = FIELD_ORDER.find(
        (name) => (formApi.getFieldMeta(name)?.errors.length ?? 0) > 0,
      );
      if (first) document.getElementById(`vol-${first}`)?.focus();
    },
  });

  return (
    <section
      id="solicitud"
      className="scroll-mt-20 border-b border-rl-border-subtle bg-rl-surface-subtle px-6 py-20 sm:py-24 lg:px-8"
    >
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.26em] text-rl-accent-ink">
            Tu siguiente vuelta
          </p>
          <h2 className="max-w-xl text-[clamp(3rem,6vw,5.5rem)] leading-[0.88] text-white">
            Queremos conocerte
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-rl-text-secondary">
            Déjanos tus datos y el evento que te interesa. Te contactaremos para confirmar
            disponibilidad, horario y rol.
          </p>

          <div className="mt-10 border-y border-rl-border-strong py-6">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-white">
              Sólo necesitas
            </p>
            <ul className="space-y-4">
              {[
                "Actitud de equipo",
                "Puntualidad y compromiso",
                "Energía para estar en movimiento",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-rl-text-secondary">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-rl-accent text-black">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <a
            href="https://wa.me/522223217136"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-11 items-center gap-3 text-sm font-semibold text-white transition-[color,transform] duration-160 hover:text-rl-accent-ink active:scale-[0.96]"
          >
            <MessageCircle className="h-5 w-5 text-rl-accent-ink" aria-hidden="true" />
            ¿Tienes dudas? Escríbenos por WhatsApp
            <span className="sr-only"> (abre en una pestaña nueva)</span>
          </a>
        </aside>

        <div className="border border-rl-border-strong bg-rl-surface-raised p-5 shadow-[0_24px_80px_rgba(0,0,0,0.28)] sm:p-8 lg:p-10">
          <div className="mb-8 border-b border-rl-border-subtle pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-rl-accent-ink">
              Solicitud de voluntariado
            </p>
            <p className="mt-2 text-sm leading-relaxed text-rl-text-secondary">
              Los campos marcados con * son obligatorios.
            </p>
          </div>

          {submitted ? (
            <div
              ref={focusSuccess}
              tabIndex={-1}
              role="status"
              className="flex flex-col items-start gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
            >
              <span className="flex h-12 w-12 items-center justify-center bg-rl-accent text-black">
                <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" />
              </span>
              <h3 className="text-3xl leading-none text-white">Solicitud recibida</h3>
              <p className="text-sm leading-relaxed text-rl-text-secondary">
                Gracias, <strong className="font-semibold text-white">{submitted.nombre}</strong>.
                Te contactaremos en{" "}
                <strong className="font-semibold text-white">{submitted.email}</strong> para
                confirmar disponibilidad, horario y rol.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(null);
                  form.reset();
                }}
                className="mt-2 inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-widest text-white/70 underline underline-offset-4 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
              >
                Enviar otra solicitud
              </button>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void form.handleSubmit();
              }}
              className="grid gap-5 sm:grid-cols-2"
            >
              <form.Field
                name="nombre"
                validators={{ onChange: ({ value }) => validateName(value) }}
              >
                {(field) => {
                  const error = fieldError(field.state.meta);
                  return (
                    <div className="sm:col-span-2">
                      <label htmlFor={`vol-${field.name}`} className={labelClass}>
                        Nombre completo <span className="text-rl-accent-ink">*</span>
                      </label>
                      <input
                        id={`vol-${field.name}`}
                        name={field.name}
                        autoComplete="name"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-required="true"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `vol-${field.name}-error` : undefined}
                        className={`${inputClass} ${error ? errBorder : okBorder}`}
                        placeholder="Tu nombre completo"
                      />
                      <FieldError id={`vol-${field.name}-error`} message={error} />
                    </div>
                  );
                }}
              </form.Field>

              <form.Field
                name="email"
                validators={{ onChange: ({ value }) => validateEmail(value) }}
              >
                {(field) => {
                  const error = fieldError(field.state.meta);
                  return (
                    <div>
                      <label htmlFor={`vol-${field.name}`} className={labelClass}>
                        Email <span className="text-rl-accent-ink">*</span>
                      </label>
                      <input
                        id={`vol-${field.name}`}
                        name={field.name}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-required="true"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `vol-${field.name}-error` : undefined}
                        className={`${inputClass} ${error ? errBorder : okBorder}`}
                        placeholder="tu@email.com"
                      />
                      <FieldError id={`vol-${field.name}-error`} message={error} />
                    </div>
                  );
                }}
              </form.Field>

              <form.Field
                name="telefono"
                validators={{ onChange: ({ value }) => validatePhone(value, true) }}
              >
                {(field) => {
                  const error = fieldError(field.state.meta);
                  return (
                    <div>
                      <label htmlFor={`vol-${field.name}`} className={labelClass}>
                        Teléfono <span className="text-rl-accent-ink">*</span>
                      </label>
                      <input
                        id={`vol-${field.name}`}
                        name={field.name}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-required="true"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `vol-${field.name}-error` : undefined}
                        className={`${inputClass} ${error ? errBorder : okBorder}`}
                        placeholder="+52 55 0000 0000"
                      />
                      <FieldError id={`vol-${field.name}-error`} message={error} />
                    </div>
                  );
                }}
              </form.Field>

              <form.Field
                name="ciudad"
                validators={{
                  onChange: ({ value }) => validateRequired(value, "Selecciona un evento."),
                }}
              >
                {(field) => {
                  const error = fieldError(field.state.meta);
                  return (
                    <div className="sm:col-span-2">
                      <label htmlFor={`vol-${field.name}`} className={labelClass}>
                        Evento de interés <span className="text-rl-accent-ink">*</span>
                      </label>
                      <div className="relative">
                        <select
                          id={`vol-${field.name}`}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-required="true"
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `vol-${field.name}-error` : undefined}
                          className={`${inputClass} appearance-none pr-12 ${error ? errBorder : okBorder}`}
                        >
                          <option value="" disabled>
                            Selecciona un evento
                          </option>
                          {events.map((event) => (
                            <option key={event.id} value={event.id}>
                              {event.name.replace("runluv® ", "")} —{" "}
                              {eventMonth.format(new Date(event.date))}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-white/60"
                          aria-hidden="true"
                        />
                      </div>
                      <FieldError id={`vol-${field.name}-error`} message={error} />
                    </div>
                  );
                }}
              </form.Field>

              <form.Field name="experiencia">
                {(field) => (
                  <div className="sm:col-span-2">
                    <label htmlFor={`vol-${field.name}`} className={labelClass}>
                      Preferencias y experiencia{" "}
                      <span className="font-normal tracking-normal text-white/60">(opcional)</span>
                    </label>
                    <textarea
                      id={`vol-${field.name}`}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      rows={5}
                      className={`${inputClass} ${okBorder} resize-none py-3`}
                      placeholder="Cuéntanos qué área prefieres, tu disponibilidad y si tienes experiencia en eventos o logística."
                    />
                  </div>
                )}
              </form.Field>

              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                  <Button
                    type="submit"
                    size="lg"
                    // `accent` en vez de `primary` con el lima pegado por
                    // className: la variante ya existe en Button y trae su
                    // resplandor y su estado deshabilitado correctos.
                    variant="accent"
                    className="mt-2 w-full sm:col-span-2"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Enviando…" : "Enviar solicitud"}
                  </Button>
                )}
              </form.Subscribe>
              <p className="text-xs leading-relaxed text-rl-text-muted sm:col-span-2">
                Al enviar, guardamos tus datos para ponernos en contacto contigo. Consulta nuestro{" "}
                <a
                  href="/privacidad"
                  className="inline-flex min-h-11 items-center text-white underline decoration-white/40 underline-offset-4 transition-[color,decoration-color] duration-160 hover:text-rl-accent-ink hover:decoration-rl-accent-ink"
                >
                  aviso de privacidad
                </a>
                .
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
