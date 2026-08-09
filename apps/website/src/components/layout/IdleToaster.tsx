import { lazy, Suspense, useEffect, useState } from "react";
import { resolvedTheme, subscribeToTheme } from "@/lib/theme";

const DeferredToaster = lazy(() => import("sonner").then(({ Toaster }) => ({ default: Toaster })));

export function IdleToaster() {
  const [ready, setReady] = useState(false);
  // Sonner pinta sus propios iconos y su botón de cerrar según `theme`. Con
  // "dark" fijo, un toast sobre el tema claro salía con glifos oscuros
  // invisibles: el fondo del toast sí venía de los tokens, los iconos no.
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setTheme(resolvedTheme());
    return subscribeToTheme(setTheme);
  }, []);

  useEffect(() => {
    const idleWindow = window as unknown as {
      requestIdleCallback?: typeof window.requestIdleCallback;
      cancelIdleCallback?: typeof window.cancelIdleCallback;
    };
    if (idleWindow.requestIdleCallback) {
      const id = idleWindow.requestIdleCallback(() => setReady(true), { timeout: 2500 });
      return () => idleWindow.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(id);
  }, []);

  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <DeferredToaster
        position="bottom-right"
        theme={theme}
        toastOptions={{
          style: {
            background: "var(--color-rl-surface-overlay)",
            border: "1px solid var(--color-rl-border-strong)",
            color: "var(--color-rl-text-primary)",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </Suspense>
  );
}
