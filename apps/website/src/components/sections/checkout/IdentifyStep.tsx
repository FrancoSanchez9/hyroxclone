import { ArrowRight, UserRound } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Primer paso del checkout. La compra de invitado SIEMPRE fue posible (orders.user_id
 * es nullable), pero la pantalla anterior ponía "Iniciar sesión" como botón primario y
 * escondía al invitado detrás de un separador y de un correo obligatorio: la gente leía
 * "tengo que crear cuenta para comprar" y se iba. Aquí la jerarquía queda invertida —
 * comprar es la acción primaria y la cuenta es un atajo opcional con beneficio explícito.
 */
export function IdentifyStep({
  onLogin,
  onContinueAsGuest,
}: {
  onLogin: () => void;
  onContinueAsGuest: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-white/55">
        No necesitas cuenta para inscribirte. Con tu nombre y un contacto —correo o WhatsApp— basta.
      </p>

      <div className="flex flex-col gap-2">
        <Button variant="primary" size="lg" className="w-full" onClick={onContinueAsGuest}>
          Continuar como invitado <ArrowRight size={16} />
        </Button>
        <p className="text-[11px] text-white/40">Dos pasos: tus datos y el pago.</p>
      </div>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">o</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <button
        type="button"
        onClick={onLogin}
        className="group flex w-full items-start gap-4 border border-white/15 bg-white/[0.04] p-5 text-left transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-white/60" />
        <span className="flex-1">
          <span className="flex items-center gap-2 text-base font-semibold text-white">
            Entrar con mi número o correo
            <ArrowRight
              size={16}
              className="transition-transform duration-150 group-hover:translate-x-1"
            />
          </span>
          <span className="mt-1 block text-sm text-white/55">
            Llenamos tus datos por ti y el boleto queda guardado en tu panel, junto con tus sellos
            del pasaporte.
          </span>
          {/* El botón navega fuera del checkout; sin esta promesa explícita la gente
              teme perder lo que ya eligió y prefiere no tocarlo. */}
          <span className="mt-2 block text-[11px] text-white/40">
            Te regresamos aquí con tu inscripción tal como la dejaste.
          </span>
        </span>
      </button>
    </div>
  );
}
