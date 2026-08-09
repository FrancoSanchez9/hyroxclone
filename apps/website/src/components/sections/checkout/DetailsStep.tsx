import { useState } from "react";
import { User, Mail, Phone, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  inputCls,
  inputErrorCls,
  labelCls,
  fieldErrorCls,
  isEmail,
} from "@/components/sections/checkout/shared";
import { formatMx, isValidMx, toE164Mx } from "@/lib/phone";
import { cn } from "@/lib/utils";

export function DetailsStep({
  name,
  onNameChange,
  email,
  onEmailChange,
  phone,
  onPhoneChange,
  showBack,
  onBack,
  onContinue,
}: {
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  showBack: boolean;
  onBack: () => void;
  onContinue: () => void;
}) {
  // Solo se marca error cuando hay algo escrito: un campo vacío es una opción válida
  // (basta con el correo), no un error que regañar de entrada.
  const phoneTouched = phone.trim().length > 0;
  const phoneOk = isValidMx(phone);
  const emailTouched = email.trim().length > 0;
  const emailOk = isEmail(email);

  // El nombre sí es obligatorio, pero sólo reclama después de que el campo perdió
  // el foco: señalar en rojo un campo que aún no terminas de escribir es ruido.
  const [nameBlurred, setNameBlurred] = useState(false);
  const nameOk = name.trim().length > 0;
  const showNameError = nameBlurred && !nameOk;
  const showEmailError = emailTouched && !emailOk;
  const showPhoneError = phoneTouched && !phoneOk;

  // La normalización ocurre al salir del campo, nunca en cada tecla: reescribir el
  // valor mientras se escribe pelea con el cursor y con el autocompletado del móvil.
  // Dejar el campo ya en forma canónica es lo que evita que "+52 1 55..." y "55..."
  // acaben siendo dos personas distintas cuando la fase 8 confirme por WhatsApp.
  const normalizeOnBlur = () => {
    const e164 = toE164Mx(phone);
    if (e164) onPhoneChange(formatMx(e164));
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-white/70">¿A nombre de quién va la inscripción?</p>
      <label className="flex flex-col gap-2">
        <span className={labelCls}>
          Nombre completo <span aria-hidden="true">*</span>
          <span className="sr-only">(obligatorio)</span>
        </span>
        <div className="relative">
          <User
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
            aria-hidden="true"
          />
          <input
            type="text"
            autoComplete="name"
            required
            aria-required="true"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            onBlur={() => setNameBlurred(true)}
            placeholder="Nombre y apellido"
            aria-invalid={showNameError}
            aria-describedby={showNameError ? "checkout-name-error" : undefined}
            className={cn(inputCls, showNameError && inputErrorCls)}
          />
        </div>
        {showNameError && (
          <span id="checkout-name-error" role="alert" className={fieldErrorCls}>
            Necesitamos un nombre para emitir el boleto.
          </span>
        )}
      </label>
      <label className="flex flex-col gap-2">
        <span className={labelCls}>Correo</span>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
            aria-hidden="true"
          />
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="tu@correo.com"
            aria-invalid={showEmailError}
            aria-describedby={showEmailError ? "checkout-email-error" : undefined}
            className={cn(inputCls, showEmailError && inputErrorCls)}
          />
        </div>
        {showEmailError && (
          <span id="checkout-email-error" role="alert" className={fieldErrorCls}>
            Revisa el correo: falta la arroba o el dominio.
          </span>
        )}
      </label>
      <label className="flex flex-col gap-2">
        <span className={labelCls}>WhatsApp</span>
        <div className="relative">
          <Phone
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
            aria-hidden="true"
          />
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            onBlur={normalizeOnBlur}
            placeholder="55 1234 5678"
            aria-invalid={showPhoneError}
            aria-describedby={showPhoneError ? "checkout-phone-error" : "checkout-phone-hint"}
            className={cn(inputCls, showPhoneError && inputErrorCls)}
          />
        </div>
        {showPhoneError ? (
          <span id="checkout-phone-error" role="alert" className={fieldErrorCls}>
            Escribe los 10 dígitos con lada, por ejemplo 55 1234 5678.
          </span>
        ) : (
          <span id="checkout-phone-hint" className="text-xs text-white/60">
            Con uno de los dos basta: ahí te mandamos la confirmación y tu boleto.
          </span>
        )}
      </label>
      <div className="mt-1 flex gap-3">
        {showBack && (
          <Button variant="ghost" size="lg" onClick={onBack}>
            <ArrowLeft size={16} aria-hidden="true" /> Atrás
          </Button>
        )}
        <Button
          variant="primary"
          size="lg"
          className="flex-1"
          // El correo dejó de ser obligatorio: quien entró con puro teléfono no tiene
          // uno, y exigirlo aquí lo dejaba atrapado sin poder pagar. Un teléfono a
          // medias sí frena: dejarlo pasar por tener correo lo tiraría en silencio y
          // el corredor creería que le va a llegar el boleto por WhatsApp.
          disabled={!nameOk || showPhoneError || showEmailError || !(emailOk || phoneOk)}
          onClick={onContinue}
        >
          Continuar al pago <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
