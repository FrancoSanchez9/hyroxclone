/**
 * Borrado con confirmación en línea, compartido por todo el panel.
 *
 * El patrón nació en la tabla de eventos («¿Eliminar? Sí / No») y era el único
 * sitio que preguntaba: contenido y resultados borraban al primer clic. Un
 * gimnasio, un récord o una división de resultados no se recuperan desde el
 * panel, así que la pregunta no es opcional — y tiene que verse igual en los
 * tres sitios para que el admin sepa qué esperar.
 *
 * Se confirma en la propia fila, sin modal: el contexto de qué se está borrando
 * queda a la vista, que es justo lo que un diálogo genérico pierde.
 */
import { useId, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function ConfirmDelete({
  label,
  question = "¿Eliminar?",
  busy = false,
  disabled = false,
  onConfirm,
  className,
}: {
  /** Qué se borra, en claro: «Eliminar runluv® Puebla». */
  label: string;
  question?: string;
  busy?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const questionId = useId();

  if (asking) {
    return (
      <div className={cn("flex items-center justify-end gap-2", className)}>
        <span id={questionId} className="text-xs text-white/60">
          {question}
        </span>
        <button
          type="button"
          disabled={busy}
          aria-describedby={questionId}
          onClick={() => onConfirm()}
          className="min-h-11 border border-rl-danger px-3 text-xs font-bold uppercase tracking-widest text-rl-danger transition-colors duration-150 hover:bg-rl-danger/10 disabled:opacity-40"
        >
          {busy ? "…" : "Sí, eliminar"}
        </button>
        <button
          type="button"
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          disabled={busy}
          onClick={() => {
            setAsking(false);
            triggerRef.current?.focus();
          }}
          className="min-h-11 border border-white/20 px-3 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white disabled:opacity-40"
        >
          No
        </button>
      </div>
    );
  }

  return (
    <button
      ref={triggerRef}
      type="button"
      disabled={disabled || busy}
      onClick={() => setAsking(true)}
      aria-label={label}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center border border-white/15 text-white/60 transition-colors duration-150 hover:border-rl-danger hover:text-rl-danger active:scale-[0.94] disabled:pointer-events-none disabled:opacity-30",
        className,
      )}
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
