import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

/**
 * `useLayoutEffect` avisa en SSR porque allí no hay layout que medir. En el
 * servidor no llega a ejecutarse nada de esto, así que degradamos a `useEffect`
 * para no ensuciar la consola del render.
 */
const useIsomorphicLayoutEffect = typeof document !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Revela un elemento la primera vez que entra al viewport.
 *
 * REGLA DEL ESTADO INICIAL: devuelve `true` durante SSR y durante el primer render
 * del cliente, es decir, el marcado se sirve en su estado FINAL. Antes arrancaba en
 * `false` y el HTML del servidor mandaba los encabezados con `translate-y-[110%]`
 * dentro de un `overflow-hidden` y los bloques con `opacity-0`: sin JS, con el JS
 * lento o con el observer retrasado, el sitio se veía como secciones vacías. Es el
 * mismo motivo por el que `ui/PageHero.tsx` anima su hero con keyframes CSS.
 *
 * La animación se "arma" después, en un layout effect (antes del primer pintado del
 * cliente) y sólo para los elementos que en ese momento están FUERA del viewport —
 * a esos nadie los está viendo, así que pasar de final a inicial es invisible y la
 * entrada que percibe el usuario al hacer scroll es exactamente la de siempre. Lo
 * que ya estaba en pantalla se queda en su estado final: animarlo sería animar algo
 * que el usuario ya vio pintado.
 */
export function useInViewOnce<T extends Element>(
  ref: RefObject<T | null>,
  rootMargin = "0px 0px -80px",
) {
  const [inView, setInView] = useState(true);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (
      !window.IntersectionObserver ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const rect = element.getBoundingClientRect();
    const visibleNow = rect.top < window.innerHeight && rect.bottom > 0;
    if (visibleNow) return;

    setInView(false);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { rootMargin },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}
