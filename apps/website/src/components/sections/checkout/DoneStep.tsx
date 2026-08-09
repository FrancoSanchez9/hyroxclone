import { m } from "framer-motion";
import { Check, CalendarDays, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { OrderSummary } from "@/components/sections/checkout/OrderSummary";
import { ACCENT } from "@/lib/theme";

/**
 * Pantalla final del checkout simulado.
 *
 * No hay pasarela de pago ni envío de correo: el `setTimeout` de checkout.tsx no cobra
 * ni escribe en ningún buzón. Por eso el copy habla de un lugar APARTADO y de un
 * contacto posterior del equipo, no de una compra confirmada ni de un boleto enviado.
 * Cuando exista PSP real, esta pantalla es el punto donde el lenguaje vuelve a
 * "confirmado".
 */
export function DoneStep({
  email,
  phoneLabel,
  eventName,
  eventDateLabel,
  eventPlaceLabel,
  division,
  category,
  qty,
  tierLabel,
  totalLabel,
  orderId,
  onBackToEvent,
  onViewDashboard,
  onBackHome,
}: {
  email: string;
  /** Teléfono ya normalizado y legible ("+52 55 1234 5678"); vacío si no dejó ninguno. */
  phoneLabel: string;
  eventName: string;
  /** Fecha ya formateada del evento ("14 de Marzo 2026"). */
  eventDateLabel: string;
  /** Sede legible del evento ("Autódromo …, Amozoc"). */
  eventPlaceLabel: string;
  division: string;
  category: string;
  qty: number;
  tierLabel?: string;
  totalLabel: string;
  orderId: string;
  onBackToEvent: () => void;
  onViewDashboard: () => void;
  onBackHome: () => void;
}) {
  const contactLabel = email || phoneLabel;

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <m.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", duration: 0.5, bounce: 0.25 }}
        className="flex h-20 w-20 items-center justify-center rounded-full"
        style={{ background: ACCENT }}
      >
        {/* text-black correcto: va sobre relleno lima. */}
        <Check size={40} strokeWidth={3} className="text-black" aria-hidden="true" />
      </m.div>
      <div>
        <h2
          className="text-3xl uppercase tracking-wide text-white"
          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
        >
          Apartamos tu lugar
        </h2>
        <p className="mt-2 text-sm text-white/60">
          {contactLabel ? (
            <>
              Tu inscripción quedó registrada con el folio de abajo. El equipo de runluv® te
              contacta a <span className="font-semibold text-white">{contactLabel}</span> para
              completar el pago y cerrar tu lugar.
            </>
          ) : (
            "Tu inscripción quedó registrada con el folio de abajo. El equipo de runluv® te contacta por el medio que registraste para completar el pago y cerrar tu lugar."
          )}
        </p>
        <p className="mt-2 text-xs text-white/60">
          Todavía no se hizo ningún cargo: el monto de abajo es el total por pagar.
        </p>
      </div>

      {/* Cuándo y dónde corre. Antes el corredor terminaba el flujo sin ver ni fecha ni sede. */}
      <div className="w-full border border-white/10 bg-white/[0.03] p-5 text-left">
        <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
          Cuándo y dónde
        </p>
        <div className="mt-3 flex flex-col gap-2 text-sm text-white">
          <span className="flex items-start gap-2.5">
            <CalendarDays
              size={16}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-rl-accent-ink"
            />
            {eventDateLabel}
          </span>
          <span className="flex items-start gap-2.5">
            <MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-rl-accent-ink" />
            {eventPlaceLabel}
          </span>
        </div>
      </div>

      <OrderSummary
        eventName={eventName}
        division={division}
        category={category}
        qty={qty}
        tierLabel={tierLabel}
        total={totalLabel}
        orderId={orderId}
      />

      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <Button variant="accent" size="lg" className="flex-1" onClick={onBackToEvent}>
          Volver al evento
        </Button>
        {/* El panel todavía no lista órdenes, así que es acción secundaria: no puede
            ser el destino que se promete tras "apartar" un lugar. */}
        <Button variant="outline" size="lg" className="flex-1" onClick={onViewDashboard}>
          Ver mi panel
        </Button>
      </div>
      <Button variant="ghost" size="sm" onClick={onBackHome}>
        Volver al inicio
      </Button>
    </div>
  );
}
