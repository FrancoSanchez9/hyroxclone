/**
 * El modal del panel, sobre `<dialog>` nativo.
 *
 * Antes los dos modales del admin (inscritos y alta/edición de evento) eran un
 * `<div class="fixed inset-0">`: sin `role`, sin trampa de foco, sin Escape y
 * sin devolver el foco al botón que los abrió. El elemento nativo da las cuatro
 * cosas gratis — aquí sólo se añade el bloqueo de scroll del documento y la
 * restauración del foco, que el navegador no cubre en todos los casos.
 *
 * `onRequestClose` es una petición, no una orden: el formulario la intercepta
 * para preguntar por los cambios sin guardar antes de cerrar de verdad.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminDialog({
  labelledBy,
  onRequestClose,
  children,
  className,
}: {
  /** id del encabezado que nombra el diálogo. */
  labelledBy: string;
  onRequestClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const opener = document.activeElement as HTMLElement | null;
    if (!el.open) el.showModal();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      // Volver al disparador: sin esto el foco cae al <body> y el teclado
      // tiene que recorrer la página entera para retomar donde estaba.
      if (opener && document.contains(opener)) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={cn(
        "fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto p-4 text-white outline-none sm:p-8",
        className,
      )}
      // El velo va en el propio diálogo (ocupa el viewport) y no en `::backdrop`,
      // que vive en globals.css — fuera de este bloque de trabajo. Sale del token
      // de superficie, así que oscurece en dark y aclara en light.
      style={{
        background: "color-mix(in srgb, var(--color-rl-surface-overlay) 84%, transparent)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
      }}
      onCancel={(event) => {
        // Escape pasa por la guardia: puede haber cambios sin guardar.
        event.preventDefault();
        onRequestClose();
      }}
    >
      {children}
    </dialog>
  );
}
