import { createFileRoute } from "@tanstack/react-router";
import { guardPage } from "@/lib/site-pages";
import { seo } from "@/lib/seo";
import { useCallback, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Mail, MessageCircle, MapPin } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  firstFieldError,
  submitContactMessage,
  submitErrorMessage,
  validateEmail,
  validateMessage,
  validateName,
  validateRequired,
} from "@/lib/forms";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
    </svg>
  );
}

const channels = [
  {
    icon: Mail,
    label: "Correo",
    value: "contacto@runluv.run",
    href: "mailto:contacto@runluv.run",
  },
  {
    icon: MessageCircle,
    label: "WhatsApp",
    value: "+52 222 321 7136",
    href: "https://wa.me/522223217136",
  },
  {
    icon: InstagramIcon,
    label: "Instagram",
    // La etiqueta decía "@runluv.run" y el enlace llevaba a "runluv.mx". El
    // handle real es runluv.mx (coincide con Footer y con `sameAs` del schema),
    // así que lo que estaba mal era el texto visible, no el destino.
    value: "@runluv.mx",
    href: "https://www.instagram.com/runluv.mx",
  },
  {
    icon: LinkedInIcon,
    label: "LinkedIn",
    value: "/company/runluv",
    href: "https://www.linkedin.com/company/runluv",
  },
];

const sectionVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
};

const subjects = [
  "Información general",
  "Llevar runluv® a mi ciudad (gobiernos)",
  "Inscripciones a eventos",
  "Patrocinios y aliados comerciales",
  "Prensa y medios",
  "Otro",
];

/** El compromiso concreto que sustituye al vago "lo antes posible". */
const RESPONSE_PROMISE = "Te respondemos en menos de 48 horas hábiles";

/** Orden visual de los campos: define a cuál se manda el foco al fallar. */
const FIELD_ORDER = ["nombre", "email", "asunto", "mensaje"] as const;

const inputBase =
  "w-full border bg-rl-card2 px-4 py-3 text-sm text-white placeholder-white/40 outline-none transition-colors duration-150 focus:border-rl-accent-ink focus-visible:ring-2 focus-visible:ring-rl-accent-ink";
const okBorder = "border-rl-border";
const errBorder = "border-rl-danger";
const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-widest text-white/60";

/**
 * Un error solo se muestra cuando la persona ya tocó el campo (o intentó
 * enviar, que marca todos como tocados): gritarle "escribe tu nombre" a un
 * formulario recién abierto es ruido, no ayuda.
 */
function fieldError(meta: { isTouched: boolean; errors: readonly unknown[] }): string | undefined {
  return meta.isTouched ? firstFieldError(meta.errors) : undefined;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-rl-danger">
      {message}
    </p>
  );
}

function ContactoPage() {
  const [submitted, setSubmitted] = useState<{ nombre: string; email: string } | null>(null);

  // El bloque de éxito reemplaza al formulario: sin mover el foco, quien usa
  // lector de pantalla se queda leyendo un formulario que ya no existe.
  const focusSuccess = useCallback((node: HTMLDivElement | null) => {
    node?.focus();
  }, []);

  const form = useForm({
    defaultValues: {
      nombre: "",
      email: "",
      asunto: "",
      mensaje: "",
    },
    // Solo se confirma si la base aceptó el insert: un "¡Enviado!" sobre un
    // mensaje perdido es peor que un error honesto.
    onSubmit: async ({ value }) => {
      try {
        await submitContactMessage({
          name: value.nombre,
          email: value.email,
          subject: value.asunto,
          message: value.mensaje,
        });
        setSubmitted({ nombre: value.nombre.trim(), email: value.email.trim() });
        toast.success("¡Mensaje enviado!", { description: `${RESPONSE_PROMISE}.` });
      } catch (error) {
        toast.error("No se pudo enviar", { description: submitErrorMessage(error) });
      }
    },
    // Enviar y no ver nada moverse es el peor final posible: el foco viaja al
    // primer campo que falló, que además arrastra la vista hasta su mensaje.
    onSubmitInvalid: ({ formApi }) => {
      const first = FIELD_ORDER.find(
        (name) => (formApi.getFieldMeta(name)?.errors.length ?? 0) > 0,
      );
      if (first) document.getElementById(`contacto-${first}`)?.focus();
    },
  });

  // `div`, no `main`: el landmark único del documento ya lo aporta RootLayout
  // (`<main id="main-content">`) y esta ruta se renderiza dentro de él — dos
  // `main` anidados invalidan el marcado y confunden a los lectores de pantalla.
  return (
    <div className="min-h-screen bg-rl-dark text-white">
      <PageHero
        badge="CONTACTO"
        title="HABLEMOS"
        subtitle="¿Tienes una duda, propuesta o quieres llevar runluv® a tu ciudad? Escríbenos."
      />

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={sectionVariants}
        className="py-20 px-6 border-t border-rl-border"
      >
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.2fr]">
          {/* Canales de contacto */}
          <div>
            <Badge variant="dark" className="mb-4 border border-[#3a3a4a]">
              CANALES
            </Badge>
            <h2
              className="mb-8 text-[clamp(2rem,6vw,3.5rem)] leading-none text-white"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              ENCUÉNTRANOS
            </h2>

            <div className="space-y-3">
              {channels.map((channel) => (
                <a
                  key={channel.label}
                  href={channel.href}
                  target={channel.href.startsWith("http") ? "_blank" : undefined}
                  rel={channel.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="group flex items-center gap-4 border border-rl-border bg-rl-card px-5 py-4 transition-[border-color,transform] duration-[160ms] hover:border-rl-accent-ink focus-visible:outline-2 focus-visible:outline-rl-accent-ink focus-visible:outline-offset-2 active:scale-[0.98]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-rl-accent-ink/10">
                    <channel.icon className="h-5 w-5 text-rl-accent-ink" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs uppercase tracking-widest text-white/60">
                      {channel.label}
                    </span>
                    <span className="block truncate text-sm font-medium text-white group-hover:text-rl-accent-ink">
                      {channel.value}
                    </span>
                  </span>
                </a>
              ))}

              <div className="flex items-center gap-4 border border-rl-border bg-rl-card px-5 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-rl-accent-ink/10">
                  <MapPin className="h-5 w-5 text-rl-accent-ink" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs uppercase tracking-widest text-white/60">
                    Ubicación
                  </span>
                  <span className="block text-sm font-medium text-white">México</span>
                </span>
              </div>
            </div>
          </div>

          {/* Formulario */}
          <div>
            <Badge variant="outline" className="mb-4 text-rl-accent-ink border-rl-accent-ink/30">
              FORMULARIO
            </Badge>
            <h2
              className="mb-8 text-[clamp(2rem,6vw,3.5rem)] leading-none text-white"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              ESCRÍBENOS
            </h2>

            {submitted ? (
              <motion.div
                ref={focusSuccess}
                tabIndex={-1}
                role="status"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="rounded-lg border border-rl-accent-ink/30 bg-rl-accent-ink/5 px-6 py-8 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
              >
                <p
                  className="mb-2 text-2xl text-rl-accent-ink"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.05em" }}
                >
                  ¡MENSAJE ENVIADO!
                </p>
                <p className="text-sm text-white/70">
                  Gracias, <strong className="font-semibold text-white">{submitted.nombre}</strong>.{" "}
                  {RESPONSE_PROMISE} a{" "}
                  <strong className="font-semibold text-white">{submitted.email}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(null);
                    form.reset();
                  }}
                  className="mt-5 inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-widest text-white/70 underline underline-offset-4 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
                >
                  Enviar otro mensaje
                </button>
              </motion.div>
            ) : (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void form.handleSubmit();
                }}
                className="space-y-5"
              >
                <form.Field
                  name="nombre"
                  validators={{ onChange: ({ value }) => validateName(value) }}
                >
                  {(field) => {
                    const error = fieldError(field.state.meta);
                    return (
                      <div>
                        <label htmlFor={`contacto-${field.name}`} className={labelCls}>
                          Nombre completo <span className="text-rl-accent-ink">*</span>
                        </label>
                        <input
                          id={`contacto-${field.name}`}
                          name={field.name}
                          autoComplete="name"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          aria-required="true"
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `contacto-${field.name}-error` : undefined}
                          className={`${inputBase} ${error ? errBorder : okBorder}`}
                          placeholder="Tu nombre completo"
                        />
                        <FieldError id={`contacto-${field.name}-error`} message={error} />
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
                        <label htmlFor={`contacto-${field.name}`} className={labelCls}>
                          Email <span className="text-rl-accent-ink">*</span>
                        </label>
                        <input
                          id={`contacto-${field.name}`}
                          name={field.name}
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          aria-required="true"
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `contacto-${field.name}-error` : undefined}
                          className={`${inputBase} ${error ? errBorder : okBorder}`}
                          placeholder="tu@email.com"
                        />
                        <FieldError id={`contacto-${field.name}-error`} message={error} />
                      </div>
                    );
                  }}
                </form.Field>

                <form.Field
                  name="asunto"
                  validators={{
                    onChange: ({ value }) => validateRequired(value, "Selecciona un asunto."),
                  }}
                >
                  {(field) => {
                    const error = fieldError(field.state.meta);
                    return (
                      <div>
                        <label htmlFor={`contacto-${field.name}`} className={labelCls}>
                          Asunto <span className="text-rl-accent-ink">*</span>
                        </label>
                        <select
                          id={`contacto-${field.name}`}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          aria-required="true"
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `contacto-${field.name}-error` : undefined}
                          className={`${inputBase} appearance-none ${error ? errBorder : okBorder}`}
                        >
                          <option value="" disabled>
                            Selecciona un tema
                          </option>
                          {subjects.map((subject) => (
                            <option key={subject} value={subject}>
                              {subject}
                            </option>
                          ))}
                        </select>
                        <FieldError id={`contacto-${field.name}-error`} message={error} />
                      </div>
                    );
                  }}
                </form.Field>

                <form.Field
                  name="mensaje"
                  validators={{ onChange: ({ value }) => validateMessage(value) }}
                >
                  {(field) => {
                    const error = fieldError(field.state.meta);
                    return (
                      <div>
                        <label htmlFor={`contacto-${field.name}`} className={labelCls}>
                          Mensaje <span className="text-rl-accent-ink">*</span>
                        </label>
                        <textarea
                          id={`contacto-${field.name}`}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          rows={5}
                          aria-required="true"
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `contacto-${field.name}-error` : undefined}
                          className={`${inputBase} resize-none ${error ? errBorder : okBorder}`}
                          placeholder="Cuéntanos en qué podemos ayudarte…"
                        />
                        <FieldError id={`contacto-${field.name}-error`} message={error} />
                      </div>
                    );
                  }}
                </form.Field>

                <form.Subscribe selector={(state) => state.isSubmitting}>
                  {(isSubmitting) => (
                    <Button
                      type="submit"
                      size="lg"
                      variant="primary"
                      className="w-full"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Enviando…" : "Enviar mensaje"}
                    </Button>
                  )}
                </form.Subscribe>

                <p className="text-center text-xs text-white/70">{RESPONSE_PROMISE}.</p>

                <p className="text-center text-xs text-white/60">
                  Al enviar aceptas nuestro{" "}
                  <a
                    href="/privacidad"
                    className="text-rl-accent-ink hover:underline focus-visible:outline-none focus-visible:underline"
                  >
                    Aviso de Privacidad
                  </a>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      </motion.section>
    </div>
  );
}

export const Route = createFileRoute("/contacto")({
  // Guard de página: si el admin la apaga, la URL responde 404 de verdad en vez de
  // seguir viva e indexada. Falla abierta: sin lectura de la base, se muestra.
  beforeLoad: () => guardPage("contacto"),
  head: () => ({
    meta: seo({
      title: "Contacto",
      description:
        "¿Tienes dudas o una propuesta? Contacta al equipo de runluv® por correo, WhatsApp, Instagram o LinkedIn.",
    }),
  }),
  component: ContactoPage,
});
