/**
 * Fijar el status HTTP real de la respuesta SSR.
 *
 * `throw notFound()` de TanStack Router sólo decide qué componente se pinta: se
 * revisó @tanstack/start-server-core 1.169 y no hay ningún camino que convierta un
 * match not-found en un 404 de HTTP, así que la respuesta seguiría saliendo 200.
 * Y una página apagada que responde 200 sigue indexada en Google, que es justo lo
 * que apagarla debía evitar.
 *
 * La rama del servidor va detrás de `import.meta.env.SSR`, que Vite reemplaza por
 * una constante: el `import()` de '@tanstack/react-start/server' desaparece del
 * bundle del navegador en vez de arrastrarlo. El try/catch cubre el caso de que no
 * haya contexto de petición (por ejemplo un preload disparado fuera del render).
 */
export async function setNotFoundStatus(): Promise<void> {
  if (!import.meta.env.SSR) return;

  try {
    const { setResponseStatus } = await import("@tanstack/react-start/server");
    setResponseStatus(404);
  } catch {
    // Sin contexto de petición no hay respuesta que marcar; el componente 404 se
    // pinta igual y no vale la pena romper la navegación por esto.
  }
}
