import { useState } from "react";
import { CreditCard, ArrowLeft, Loader2, Lock, AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PageLink } from "@/components/ui/PageLink";
import { OrderSummary } from "@/components/sections/checkout/OrderSummary";
import {
  inputCls,
  inputBareCls,
  inputErrorCls,
  labelCls,
  fieldErrorCls,
  formatCardNumber,
  formatExpiry,
  formatCvc,
  isLuhnValid,
  isExpiryValid,
  isCvcValid,
} from "@/components/sections/checkout/shared";
import { cn } from "@/lib/utils";

/**
 * Mensaje por omisión cuando la ruta reporta un fallo sin texto propio. En
 * español llano y sin jerga de pasarela: quien lee esto acaba de ver cómo su
 * compra no se completó y necesita saber dos cosas — que no le cobraron y que
 * puede volver a intentar.
 */
const DEFAULT_ERROR =
  "No pudimos completar el cobro. No se hizo ningún cargo y tus datos siguen aquí: revisa la tarjeta e inténtalo de nuevo.";

export function PaymentStep({
  eventName,
  division,
  category,
  qty,
  tierLabel,
  totalLabel,
  processing,
  error,
  onBack,
  onPay,
  onRetry,
}: {
  eventName: string;
  division: string;
  category: string;
  qty: number;
  tierLabel?: string;
  totalLabel: string;
  processing: boolean;
  /**
   * Fallo de cobro reportado por la ruta. `true` usa el texto por omisión; una
   * cadena permite un motivo específico ("tarjeta rechazada por el banco…").
   * Al ser una prop, el estado de los campos vive en este componente y NO se
   * pierde cuando el pago falla: reintentar no obliga a reteclear la tarjeta.
   */
  error?: string | boolean | null;
  onBack: () => void;
  onPay: () => void;
  /** Reintento tras un fallo. Si no se pasa, se reutiliza `onPay`. */
  onRetry?: () => void;
}) {
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  // Un campo sólo regaña después de que lo tocaste o de que intentaste pagar.
  // Estrenar el formulario con tres errores en rojo es hostilidad, no ayuda.
  const [touched, setTouched] = useState({ card: false, expiry: false, cvc: false });
  const [attempted, setAttempted] = useState(false);

  const cardOk = isLuhnValid(cardNumber);
  const expiryOk = isExpiryValid(expiry);
  const cvcOk = isCvcValid(cvc);
  const formOk = cardOk && expiryOk && cvcOk;

  const showCardError = (touched.card || attempted) && !cardOk;
  const showExpiryError = (touched.expiry || attempted) && !expiryOk;
  const showCvcError = (touched.cvc || attempted) && !cvcOk;

  const errorMessage = error ? (typeof error === "string" ? error : DEFAULT_ERROR) : null;

  const submit = () => {
    if (processing) return;
    if (!formOk) {
      setAttempted(true);
      return;
    }
    (errorMessage && onRetry ? onRetry : onPay)();
  };

  return (
    <div className="flex flex-col gap-5">
      <OrderSummary
        eventName={eventName}
        division={division}
        category={category}
        qty={qty}
        tierLabel={tierLabel}
        total={totalLabel}
      />

      {/* La declaración más importante de la pantalla iba en la letra más chica y
          con el peor contraste. Ahora abre el paso y tiene cuerpo de aviso. */}
      <p className="flex items-start gap-3 border border-rl-warning bg-rl-warning/10 p-4 text-sm leading-relaxed text-rl-text-primary">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rl-warning" aria-hidden="true" />
        <span>
          <strong className="font-bold">Pago simulado.</strong> Esta pasarela es una demostración:
          no se realiza ningún cargo real ni se guarda tu tarjeta.
        </span>
      </p>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 border border-rl-danger bg-rl-danger/10 p-4 text-left"
        >
          <p className="text-sm font-bold text-rl-danger">El pago no se completó</p>
          <p className="text-sm leading-relaxed text-rl-text-primary">{errorMessage}</p>
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            disabled={processing}
            onClick={submit}
          >
            <RotateCcw size={14} aria-hidden="true" /> Reintentar pago
          </Button>
        </div>
      )}

      <label className="flex flex-col gap-2">
        <span className={labelCls}>
          Número de tarjeta <span aria-hidden="true">*</span>
          <span className="sr-only">(obligatorio)</span>
        </span>
        <div className="relative">
          <CreditCard
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
            aria-hidden="true"
          />
          <input
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            required
            aria-required="true"
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
            onBlur={() => setTouched((t) => ({ ...t, card: true }))}
            placeholder="4242 4242 4242 4242"
            aria-invalid={showCardError}
            aria-describedby={showCardError ? "pay-card-error" : undefined}
            className={cn(inputCls, showCardError && inputErrorCls)}
          />
        </div>
        {showCardError && (
          <span id="pay-card-error" role="alert" className={fieldErrorCls}>
            Ese número de tarjeta no es válido. Revisa los dígitos.
          </span>
        )}
      </label>

      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-2">
          <span className={labelCls}>
            Vence <span aria-hidden="true">*</span>
            <span className="sr-only">(obligatorio)</span>
          </span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="cc-exp"
            required
            aria-required="true"
            value={expiry}
            onChange={(e) => setExpiry(formatExpiry(e.target.value))}
            onBlur={() => setTouched((t) => ({ ...t, expiry: true }))}
            placeholder="MM/AA"
            aria-invalid={showExpiryError}
            aria-describedby={showExpiryError ? "pay-expiry-error" : undefined}
            className={cn(inputBareCls, showExpiryError && inputErrorCls)}
          />
          {showExpiryError && (
            <span id="pay-expiry-error" role="alert" className={fieldErrorCls}>
              Escribe una fecha vigente en formato MM/AA.
            </span>
          )}
        </label>
        <label className="flex flex-1 flex-col gap-2">
          <span className={labelCls}>
            CVC <span aria-hidden="true">*</span>
            <span className="sr-only">(obligatorio)</span>
          </span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="cc-csc"
            required
            aria-required="true"
            value={cvc}
            onChange={(e) => setCvc(formatCvc(e.target.value))}
            onBlur={() => setTouched((t) => ({ ...t, cvc: true }))}
            placeholder="123"
            aria-invalid={showCvcError}
            aria-describedby={showCvcError ? "pay-cvc-error" : undefined}
            className={cn(inputBareCls, showCvcError && inputErrorCls)}
          />
          {showCvcError && (
            <span id="pay-cvc-error" role="alert" className={fieldErrorCls}>
              Son los 3 o 4 dígitos del reverso.
            </span>
          )}
        </label>
      </div>

      <p className="text-xs text-white/60">
        Los campos marcados con <span aria-hidden="true">*</span> son obligatorios.
      </p>

      <div className="mt-1 flex gap-3">
        <Button variant="ghost" size="lg" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" /> Atrás
        </Button>
        <Button
          variant="primary"
          size="lg"
          className="flex-1"
          disabled={processing}
          onClick={submit}
        >
          {processing ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Procesando…
            </>
          ) : (
            <>Pagar {totalLabel}</>
          )}
        </Button>
      </div>

      {/* Fila de tranquilidad. Sin sellos ni logos que el proyecto no tiene: sólo
          hechos verificables y dos salidas hacia una persona real. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/60">
        <span className="inline-flex items-center gap-1.5">
          <Lock size={13} aria-hidden="true" /> Pago cifrado
        </span>
        <PageLink
          to="/terminos"
          className="underline underline-offset-2 transition-colors hover:text-white"
        >
          Cancelaciones y reembolsos
        </PageLink>
        <a
          href="mailto:contacto@runluv.run"
          className="underline underline-offset-2 transition-colors hover:text-white"
        >
          ¿Dudas? contacto@runluv.run
        </a>
      </div>
    </div>
  );
}
