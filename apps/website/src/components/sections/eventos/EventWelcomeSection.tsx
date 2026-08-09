import { m } from "framer-motion";
import { CreditCard, QrCode, UserX, Clock, CalendarClock, Sunrise } from "lucide-react";
import { type RunluvEvent } from "@/data/events";
import { ACCENT_INK, EASE } from "@/lib/theme";

const EARLY_CHECKIN_RULES = [
  { icon: CreditCard, text: "Identificación oficial vigente obligatoria." },
  { icon: UserX, text: "No se permite recoger el kit en nombre de otra persona." },
  { icon: QrCode, text: "Presenta el código QR de tu confirmación de registro." },
];

export function EventWelcomeSection({ event }: { event: RunluvEvent }) {
  const paragraphs = event.description ?? (event.about ? [event.about] : []);

  return (
    <>
      {/* ── WELCOME / CITY STORY ── */}
      {event.tagline && (
        <m.section
          aria-labelledby="welcome-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, ease: EASE }}
          className="relative border-l border-rl-accent-ink/60 pl-6 sm:pl-8"
        >
          {/* La bienvenida es prosa, no un objeto: no necesita caja, franja
              superior, diagonales ni un "01" fantasma detrás. Antes eran cinco
              adornos sobre dos párrafos. Queda la regla lateral, que es lo único
              que hacía trabajo de jerarquía. */}
          <h2
            id="welcome-heading"
            className="rl-display-section uppercase text-balance"
            style={{ fontFamily: "var(--font-display)", color: ACCENT_INK }}
          >
            {event.tagline}
          </h2>
          <div className="mt-5 flex max-w-[--measure-prose] flex-col gap-4">
            {paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="text-base text-white/70 text-pretty">
                {p}
              </p>
            ))}
          </div>
        </m.section>
      )}

      {/* ── ATHLETE INFO ── */}
      <section aria-labelledby="info-heading">
        <h2
          id="info-heading"
          className="mb-4 rl-display-section text-white uppercase"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Información del evento
        </h2>

        {/* Cuatro tarjetas idénticas cuyo único contenido era la palabra
            "Próximamente" ocupaban una pantalla entera de móvil y no respondían
            ninguna pregunta. Un placeholder no es contenido: lo que el visitante
            necesita saber es QUÉ va a publicarse y CUÁNDO, y eso cabe en dos
            líneas. Cuando estos recursos existan vuelven como enlaces reales. */}
        <p className="mb-12 max-w-[--measure-prose] text-base leading-relaxed text-white/70">
          La lista de salida, el briefing técnico, el mapa del venue y los horarios de premiación se
          publican aquí <span className="font-bold text-white">3 días antes del evento</span>, junto
          con tu hora de salida.
        </p>

        {/* Check-in blocks */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, ease: EASE }}
            className="relative flex flex-col gap-4 overflow-hidden border border-white/10 bg-white/2 p-6"
          >
            <div className="flex items-center gap-3">
              <CalendarClock size={22} style={{ color: ACCENT_INK }} aria-hidden="true" />
              <h3
                className="rl-display-sub text-white uppercase"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Registro anticipado
              </h3>
            </div>
            {/* Dos campos que decían "Por confirmar" son un campo vacío repetido.
                Una frase dice lo mismo y no finge tener datos. */}
            <p className="text-sm text-white/60">
              Fecha, horario y sede se confirman semanas antes del evento.
            </p>
            <div className="mt-1 flex flex-col gap-2.5 border-t border-white/10 pt-4">
              {EARLY_CHECKIN_RULES.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-start gap-3">
                  <Icon
                    size={15}
                    className="mt-0.5 shrink-0"
                    style={{ color: ACCENT_INK }}
                    aria-hidden="true"
                  />
                  <span className="text-xs leading-relaxed text-white/60">{text}</span>
                </div>
              ))}
            </div>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay: 0.1, ease: EASE }}
            className="relative flex flex-col gap-4 overflow-hidden border border-white/10 bg-white/2 p-6"
          >
            <div className="flex items-center gap-3">
              <Sunrise size={22} style={{ color: ACCENT_INK }} aria-hidden="true" />
              <h3
                className="rl-display-sub text-white uppercase"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Registro el día del evento
              </h3>
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start gap-3">
                <Clock
                  size={15}
                  className="mt-0.5 shrink-0"
                  style={{ color: ACCENT_INK }}
                  aria-hidden="true"
                />
                <span className="text-xs leading-relaxed text-white/60">
                  Abre 90 minutos antes del primer bloque de salida.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Clock
                  size={15}
                  className="mt-0.5 shrink-0"
                  style={{ color: ACCENT_INK }}
                  aria-hidden="true"
                />
                <span className="text-xs leading-relaxed text-white/60">
                  Cierra 1 hora antes de tu salida — llegar tarde significa no poder participar.
                </span>
              </div>
            </div>
            <p
              className="mt-auto border-t border-white/10 pt-4 rl-label"
              style={{ color: ACCENT_INK }}
            >
              Reserva el día completo
            </p>
          </m.div>
        </div>
      </section>
    </>
  );
}
