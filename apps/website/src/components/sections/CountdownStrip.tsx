import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { type RunluvEvent } from "@/data/events";
import { ACCENT, ACCENT_INK } from "@/lib/theme";
import { PageLink } from "@/components/ui/PageLink";
import { eventStartMs, formatDateShort } from "@/lib/formatDate";

/**
 * Cuenta regresiva a 1 Hz con dos frenos, porque esta franja es full-width y cada
 * tick repinta toda la fila:
 *  - si la carrera ya pasó el contador está clampeado a 0 y el intervalo no llega
 *    ni a crearse: no tiene nada que contar;
 *  - si la pestaña no está visible el intervalo se apaga y al volver se resincroniza
 *    de un salto, en vez de gastar un render por segundo en segundo plano.
 */
function useCountdown(targetMs: number) {
  const [now, setNow] = useState(() => Date.now());
  const finished = targetMs - now <= 0;

  useEffect(() => {
    if (finished) return;

    let id: number | undefined;
    const stop = () => {
      if (id !== undefined) {
        window.clearInterval(id);
        id = undefined;
      }
    };
    const sync = () => {
      if (document.visibilityState !== "visible") {
        stop();
        return;
      }
      setNow(Date.now());
      if (id === undefined) id = window.setInterval(() => setNow(Date.now()), 1000);
    };

    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [finished]);

  const diff = Math.max(0, targetMs - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor(diff / 3_600_000) % 24,
    minutes: Math.floor(diff / 60_000) % 60,
    seconds: Math.floor(diff / 1_000) % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

interface CountdownStripProps {
  event: RunluvEvent;
  /** In-page anchor (e.g. "#registro"). When set, the register block scrolls instead of routing. */
  registerHref?: string;
  /**
   * En el home la franja tiene que decir a QUÉ carrera cuenta: es una de varias.
   * En la página de esa misma carrera el nombre y la fecha ya están en el hero,
   * treinta píxeles más arriba, así que repetirlos era la tercera aparición del
   * mismo dato. Ahí la franja se queda sólo con lo que aporta: el tiempo.
   */
  namesEvent?: boolean;
}

/** Full-width lime countdown strip that slides in from the left. */
export function CountdownStrip({ event, registerHref, namesEvent = true }: CountdownStripProps) {
  const { days, hours, minutes, seconds } = useCountdown(eventStartMs(event.date));

  const cells = [
    { value: days, label: "días" },
    { value: hours, label: "hrs" },
    { value: minutes, label: "min" },
    { value: seconds, label: "seg" },
  ];

  // El negro aquí es un bloque invertido DENTRO del relleno lima de la franja (lima
  // sobre negro sobre lima): es el caso documentado en que `bg-black` es correcto en
  // ambos temas, porque el fondo del que se recorta es lima fijo, no una superficie.
  const registerClass =
    "group flex items-center justify-center gap-2 bg-black px-10 py-4 rl-label transition-colors duration-[160ms] hover:bg-black/85 active:scale-[0.98] md:py-0";

  return (
    <div className="overflow-hidden">
      <div
        className="countdown-enter flex flex-col md:flex-row md:items-stretch"
        style={{ background: ACCENT }}
      >
        {/* Next race label */}
        {namesEvent ? (
          <div className="flex flex-col justify-center gap-0.5 px-6 py-4 md:py-6 md:pl-8">
            <span className="rl-label text-black/70">Próxima carrera</span>
            <span
              className="text-2xl leading-none text-black uppercase tracking-wide md:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {event.name} — {formatDateShort(event.date)}
            </span>
          </div>
        ) : (
          <div className="flex items-center px-6 py-4 md:py-6 md:pl-8">
            <span
              className="text-2xl leading-none text-black uppercase tracking-wide md:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Faltan
            </span>
          </div>
        )}

        {/* Countdown */}
        <div
          className={`flex items-center gap-3 border-t border-black/15 px-6 py-4 sm:gap-5 md:border-t-0 md:border-l md:px-10 md:py-6 ${
            namesEvent ? "md:ml-auto" : "md:mr-auto md:border-l-0 md:pl-0"
          }`}
        >
          {cells.map((cell) => (
            <div key={cell.label} className="flex items-baseline gap-1.5">
              <span
                className="tabular-nums rl-display-section text-black"
                style={{ fontFamily: "var(--font-display)" }}
                // Live countdown: the SSR value and the client's hydration value
                // differ by the elapsed seconds. Let React keep the server text and
                // update it on the first tick instead of throwing a hydration error.
                suppressHydrationWarning
              >
                {pad(cell.value)}
              </span>
              <span className="rl-label text-black/70">{cell.label}</span>
            </div>
          ))}
        </div>

        {/* Register block — inverted within the strip */}
        {registerHref ? (
          <a href={registerHref} className={registerClass} style={{ color: ACCENT_INK }}>
            Inscríbete
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </a>
        ) : (
          <PageLink
            to={event.registrationUrl}
            className={registerClass}
            style={{ color: ACCENT_INK }}
          >
            Inscríbete
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </PageLink>
        )}
      </div>
    </div>
  );
}
