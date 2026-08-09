/**
 * Fijar el status HTTP real de la respuesta SSR.
 *
 * `throw notFound()` de TanStack Router sólo decide qué componente se pinta: se
 * revisó @tanstack/start-server-core 1.169 y no hay ningún camino que convierta un
 * match not-found en un 404 de HTTP, así que la respuesta seguiría saliendo 200.
 * Y una página apagada que responde 200 sigue indexada en Google, que es justo lo
 * que apagarla debía evitar.
 *
 * Se usa `createIsomorphicFn` y no un `import()` detrás de `import.meta.env.SSR`.
 * Aquel funcionaba —el módulo del servidor no llegaba a ningún chunk del
 * navegador— pero el especificador seguía apareciendo en el grafo del cliente y la
 * protección de imports lo marcaba en cada arranque. Con esta forma el plugin de
 * Start elimina la rama del servidor, y su import con ella, en vez de que dependa
 * de que la constante se propague bien.
 */
import { createIsomorphicFn } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";

export const setNotFoundStatus = createIsomorphicFn()
  // En el navegador no hay respuesta HTTP que marcar: la navegación ya ocurrió.
  .client(() => {})
  .server(() => {
    try {
      setResponseStatus(404);
    } catch {
      // Sin contexto de petición no hay respuesta que marcar; el componente 404 se
      // pinta igual y no vale la pena romper la navegación por esto.
    }
  });
