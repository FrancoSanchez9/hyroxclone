# GEO Platform Optimization Report — www.runluv.run

Fecha: 2026-08-08

Sitio auditado: https://www.runluv.run — runluv®, carreras de running en autódromos de México.
Stack: TanStack Start + React 19, SSR, desplegado en Vercel. Repo: `/home/franco-ubuntu/Desktop/hyrox/apps/website`.
Método: 26 URLs verificadas con curl, lectura del repo, navegador Chrome real, y consultas directas a las APIs de Wikipedia, Wikidata, Bing, YouTube, LinkedIn y X. Todo lo que no se pudo verificar está listado al final como incógnita explícita.

---

## Lo que hay que arreglar antes que nada

### 1. Las 26 URLs del sitio le dicen a Google que la versión buena está en un dominio que no existe

Cada página servida trae el mismo `<link rel="canonical" href="https://runluv.mx/"/>`. El dominio `runluv.mx` no tiene registro DNS (`dig +short runluv.mx` no devuelve nada, `curl` da código 000).

Son dos fallas superpuestas: el host está muerto **y** el canonical no está diferenciado por página, así que las 26 URLs se declaran duplicado de la portada de un sitio inexistente.

**Qué deja de pasar por esto:** nadie encuentra el sitio. Bing tiene cero páginas indexadas de runluv.run (verificado: `site:runluv.run` devuelve un SERP válido de 72,369 bytes con cero bloques de resultado orgánico). Como Bing es la capa de recuperación de ChatGPT Web Search y de Copilot, la marca es hoy literalmente incitable en esos asistentes. La página /faq —con 58 preguntas y casi 20 mil caracteres de contenido real, el mejor activo del sitio— no puede aparecer en ningún lado. Cada peso invertido en contenido, en llms.txt y en permitir crawlers de IA está neutralizado por una línea de código.

Origen: `apps/website/src/routes/__root.tsx:211`. Un archivo, una línea.

### 2. El sitio le entrega a los crawlers de IA una lista de enlaces rotos

`sitemap.xml` (10 URLs), la directiva `Sitemap:` de `robots.txt` y **todos** los enlaces de `llms.txt` apuntan a runluv.mx.

**Qué deja de pasar:** el robots.txt abre la puerta a GPTBot, ClaudeBot, PerplexityBot y OAI-SearchBot —está bien configurado— y luego el llms.txt los manda a un callejón sin salida. Si un modelo intenta citar runluv, la URL que le ofrece al usuario no carga. El trabajo de redacción del llms.txt, que está bien hecho, hoy no sirve para nada.

### 3. El sitio publica atletas reales de otra marca con récords de eventos que nunca ocurrieron

`/athletes` y `/elite-15` publican en inglés a Hunter McIntyre, Lauren Weeks y Tim Wenisch —atletas reales del circuito HYROX— con "Best Time 55:23", "All Time WORLD RECORDS 2024" y un "RunLuv World Championship". El primer evento de runluv es el 12 de septiembre de 2027.

**Qué deja de pasar, y qué empieza a pasar:** si un motor de respuesta cita estas páginas, propaga afirmaciones falsas atribuidas a runluv. Cuando se detecte, el dominio pierde confianza como fuente y eso es difícil de revertir. Además le enseña a los motores que runluv es una réplica de HYROX. Hay riesgo adicional de uso no autorizado del nombre e imagen de deportistas reales. Ambas páginas son huérfanas (cero enlaces entrantes), así que retirarlas no rompe nada.

### 4. El JSON-LD declara como perfil oficial de la marca el canal de YouTube de una desconocida

El `sameAs` del schema `Organization` incluye `https://www.youtube.com/@runluv`, que pertenece a "RENNIE ROSE", creadora de Woodland, California (`externalId UCkj5HlzMqg5kPSR9ZcsZWYw`). Los otros dos —LinkedIn y X— dan 404.

**Qué deja de pasar:** `sameAs` es una declaración de identidad. Esto no es una señal ausente, es una señal falsa: Google puede fusionar la identidad de runluv con la de esa persona, o descartar todo el bloque de datos estructurados por no confiable. Bloquea cualquier panel de conocimiento correcto en el futuro. Tres de cuatro perfiles declarados son inválidos.

### 5. No hay un host canónico, y cualquier URL inventada responde 200 con permiso de indexación

`https://runluv.run/` y `https://www.runluv.run/` devuelven ambos 200 con cuerpos byte a byte idénticos (80,452 bytes) y sin redirección entre ellos. Y `curl https://www.runluv.run/pagina-que-no-existe` devuelve **200** con `robots: index, follow`.

**Qué deja de pasar:** la poca señal externa que exista se reparte entre dos sitios que los buscadores tratan como distintos —costoso para una marca sin autoridad acumulada—. Y el sitio declara que existen infinitas páginas: cualquier enlace roto o typo genera una URL indexable y vacía bajo la marca.

---

## Preparación general

- **Puntaje GEO combinado: 15/100** (promedio de las cinco plataformas: 26, 5, 9, 13.7, 22)

Lectura honesta del número: el sitio tiene buena materia prima (SSR sólido, contenido bien escrito, robots.txt correcto, CLS = 0, sin terceros) y una infraestructura de señalización completamente rota. El 15 no refleja mal contenido; refleja que el contenido no llega a ningún índice. Corregidos los cinco puntos de arriba, el sitio no salta a 80 —le falta entidad externa, que se construye con el tiempo— pero sí deja de tener un techo de cero.

---

## Puntajes por plataforma

| Plataforma                        | Puntaje  | Estado |
| --------------------------------- | -------- | ------ |
| Google AI Overviews               | 26/100   | Débil  |
| Bing Copilot                      | 22/100   | Débil  |
| Google Gemini (ecosistema Google) | 13.7/100 | Débil  |
| Perplexity AI                     | 9/100    | Débil  |
| ChatGPT Web Search                | 5/100    | Débil  |

---

## Detalle por plataforma

### Google AI Overviews — 26/100 (Débil)

| Criterio                                    | Obtenido | De  | Justificación resumida                                                                                                                                                                   |
| ------------------------------------------- | -------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Posiciona en top 10 para consultas objetivo | 0        | 20  | Cero indexación verificable. `site:runluv.run` en Bing: 0 resultados orgánicos. La búsqueda exacta "runluv" devuelve 10 de 10 resultados de runningluv.com. Cero backlinks, cero prensa. |
| Encabezados en forma de pregunta            | 2        | 10  | Un solo encabezado-pregunta en todo el sitio (el H2 "¿QUÉ ES RUNLUV?" del home). Las 58 preguntas de /faq van en `<summary>`/`<button>`, que no son encabezados.                         |
| Respuestas directas tras encabezados        | 6        | 15  | El patrón acordeón sí pone la respuesta junto a la pregunta y en SSR, pero 25 de 58 respuestas no contienen dato y 33 de 58 primeras frases no se sostienen solas.                       |
| Tablas para datos comparativos              | 0        | 10  | Cero `<table>` en las 11 páginas medidas, pese a haber al menos cuatro conjuntos claramente tabulares.                                                                                   |
| Listas para procesos/características        | 5        | 10  | Hay `<ul>` en todas las rutas, pero solo 1 `<ol>` en todo el sitio: ningún proceso secuencial está marcado como tal.                                                                     |
| FAQ con 5+ preguntas                        | 10       | 10  | 58 pares pregunta-respuesta entregados íntegros por SSR, en 10 categorías, con lenguaje real del corredor. El único criterio pleno.                                                      |
| Estadísticas con fuente                     | 0        | 10  | Las cifras del home se sirven como "0 Ciudades, 0 Modalidades". Las de llms.txt no citan fuente. Las únicas cifras duras del sitio son falsas (/athletes).                               |
| Fecha de publicación/actualización visible  | 2        | 5   | Una sola fecha en todo el sitio, escrita a mano en `FaqSearchHeader.tsx:35`. Ningún `dateModified` en el JSON-LD.                                                                        |
| Firma de autor con credenciales             | 0        | 5   | No existe /nosotros, /acerca ni /equipo. Organization sin `founder`, `foundingDate`, `logo` ni `telephone`. El plan de 12 semanas de /preparacion no tiene autor.                        |
| URL limpia + jerarquía de encabezados       | 1        | 5   | URLs limpias y en español, pero 5 rutas sin H1 y el primer encabezado del documento es siempre el H2 "Navegación principal" del menú. Cuatro slugs dicen 2026 para eventos de 2027.      |

**Brechas principales:** indexación nula (el 92% de las citas de AI Overviews viene de páginas ya en top 10, así que el techo real hoy es cero); canonical roto; cero tablas; preguntas sin encabezado; 43% de respuestas de FAQ sin dato; cero autoría; cero Event schema.

**Acciones concretas:**

1. Canonical derivado de la ruta sobre `https://www.runluv.run` (`__root.tsx:211`, más og:url en 181 y los @id del JSON-LD en 137-151).
2. Envolver cada pregunta de /faq en un `<h3>` dentro del acordeón, con `id` slug para enlace profundo (`/faq#que-es-la-ultima-vuelta`).
3. Reescribir las 25 respuestas evasivas de `src/data/faq.ts` para que la primera frase traiga el dato: precio (899 MXN Early Bird / 1,199 Regular, ya en `events.ts`), edad mínima, reembolso, contenido del kit.
4. Cuatro tablas HTML reales con `<caption>` y `<th scope>`: modalidades en /la-carrera, calendario en /eventos, precios por fase en cada ficha, niveles de club en /gimnasios.
5. H1 único en /eventos, /preparacion, /gimnasios y /ranking; bajar "Navegación principal" a `aria-label` del `<nav>`.
6. `SportsEvent` en `eventos.$eventId.tsx` y `FAQPage` solo en /faq con las 58 preguntas.
7. Renderizar en SSR los valores reales de `StatsSection.tsx` (5/3/4/1) y animar desde ellos.
8. Despublicar /athletes y /elite-15.
9. Crear /nosotros y firmar /preparacion con el coach responsable.
10. Alta en Search Console y Bing Webmaster Tools, sitemap regenerado, alta en agregadores de calendario.

---

### Bing Copilot — 22/100 (Débil)

| Criterio                                      | Obtenido | De  | Justificación resumida                                                                                                                                                            |
| --------------------------------------------- | -------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bing Webmaster Tools verificado + sitemap     | 0        | 15  | Sin `msvalidate.01` en el HTML, sin `BingSiteAuth.xml` en `public/`. El sitemap enviado sería inútil: 0 de 10 URLs resuelven.                                                     |
| Protocolo IndexNow implementado               | 0        | 15  | Sin clave en `public/`, sin una sola referencia a "indexnow" en el repo. `/indexnow.txt` devuelve el soft-404 en HTML.                                                            |
| Cobertura del índice de Bing                  | 0        | 10  | 0 bloques `b_algo` sobre un SERP válido de 72,369 bytes, con marcador de "sin resultados".                                                                                        |
| Página de empresa en LinkedIn                 | 0        | 10  | 404 en tres variantes de slug, y aun así declarada en `sameAs`. Señal de entidad clave en el ecosistema Microsoft.                                                                |
| Presencia en GitHub                           | 0        | 0   | N/A — organizador de carreras, no producto técnico. Excluido del total.                                                                                                           |
| Meta descripciones optimizadas                | 5        | 10  | Ninguna falta y 8 rutas tienen la suya, pero 7 URLs (las 5 fichas de evento, /athletes, /elite-15, /ranking) repiten la del home.                                                 |
| Señales de interacción social                 | 0        | 10  | LinkedIn 404, X "User not found", YouTube de un tercero, cero menciones en Reddit, cero backlinks.                                                                                |
| Palabras clave exactas en títulos/encabezados | 5        | 10  | 8 títulos con categoría + marca, pero 5 rutas sin H1 y las fichas de evento no contienen ni ciudad ni año ni "autódromo" en el título. Bing empareja más literalmente que Google. |
| Carga de página < 2 segundos                  | 10       | 10  | TTFB 59-66 ms en Chrome, load 221-507 ms, CLS = 0, Brotli activo, sin terceros.                                                                                                   |
| Bing Places configurado                       | 0        | 0   | N/A — sin establecimiento visitable; los autódromos son sedes de terceros. Excluido del total.                                                                                    |

**Brechas principales:** Bing no tiene ni una URL del sitio en su índice, y como Copilot se alimenta de ese índice, la marca es incitable ahí. Sin verificación de propiedad, sin IndexNow, sin LinkedIn.

**Acciones concretas:**

1. Canonical y host canónico (redirect 308 de apex a www en el panel de Vercel).
2. `sed` de runluv.mx a www.runluv.run en `sitemap.xml`, `robots.txt` y `llms.txt`; completar el sitemap a 23 URLs.
3. Alta en Bing Webmaster Tools (importable desde Search Console) y envío del sitemap corregido, **después** de arreglar el canonical.
4. Implementar IndexNow: clave UUID en `public/<clave>.txt` y POST a `api.indexnow.org` en el script de post-deploy. Para un sitio con precios Early Bird y fechas móviles, es la vía más rápida de refresco.
5. Title y description propios en las 5 fichas: "runluv® Puebla 2027 — 12 SEP, Autódromo Miguel E. Abed | Carrera en autódromo".
6. Crear la página de empresa en LinkedIn y limpiar `sameAs`.
7. 404 real desde `$.tsx` y desde el loader de `eventos.$eventId`, más `Disallow` de /admin, /dashboard y /auth en robots.txt.
8. Tablas HTML reales: Copilot cita bloques tabulares con preferencia.

---

### Google Gemini (ecosistema Google) — 13.7/100 (Débil)

| Criterio                                             | Obtenido | De  | Justificación resumida                                                                                                                                                      |
| ---------------------------------------------------- | -------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel de conocimiento de Google                      | 0        | 15  | Sin ítem en Wikidata (`search:[]`), sin artículo en Wikipedia (totalhits:0 en ES y EN), sin prensa, sin backlinks. Todos los @id del JSON-LD anclados a un dominio sin DNS. |
| Google Business Profile completo                     | 0        | 10  | No detectado. Sin domicilio verificable: el schema solo declara `addressCountry: MX`.                                                                                       |
| Canal de YouTube con contenido del tema              | 0        | 20  | No existe. `@runluv` pertenece a un tercero; `@runluvmx` y `@runluvrun` dan 404 (libres). Criterio de mayor peso, en cero absoluto.                                         |
| Datos estructurados Schema.org                       | 5        | 15  | 4 bloques presentes pero idénticos en las 26 URLs, con @id en el dominio muerto, FAQPage inyectado en /privacidad y /admin, y sin Event, Offer, Place ni BreadcrumbList.    |
| Presencia en ecosistema Google (Scholar, News, Maps) | 0        | 10  | Cero en las tres. Tampoco figura en los agregadores que Google sí indexa.                                                                                                   |
| Optimización de imágenes                             | 5        | 10  | Todas con `alt` y con `width`/`height`, alt descriptivos en tarjetas de sede. Pero nombres de archivo son IDs de Unsplash, cero `srcset`, y 1,622 KB sin caché.             |
| Señales E-E-A-T                                      | 0        | 10  | Sin /nosotros, sin autores, sin razón social; y contenido falso publicado como hecho en /athletes y /elite-15.                                                              |
| Google Merchant Center                               | 0        | 0   | N/A — vende inscripciones a eventos, que se declaran vía Event/Offer, no por feed de productos. Excluido; total normalizado sobre 95.                                       |
| Contenido multimodal                                 | 3        | 5   | Texto sustancioso e imagen razonablemente trabajada. Video: cero, sin `<video>`, sin embeds, sin `VideoObject`.                                                             |

**Brechas principales:** cero video en todo el ecosistema (20 de 95 puntos aplicables), grafo de entidad anclado a un dominio inexistente, cero Event schema pese a 5 carreras con fecha y precio ya en el repo, cero E-E-A-T.

**Acciones concretas:**

1. Quitar hoy las cuatro URLs del `sameAs`, empezando por el YouTube ajeno.
2. `SITE_URL = "https://www.runluv.run"` en `src/lib/seo.ts` y derivar de ahí canonical, og:url y todos los @id.
3. Despublicar /athletes y /elite-15; revisar /ranking (250,743 bytes de HTML, 37 imágenes) con la misma lupa antes de dejarla indexable.
4. Crear el canal en `@runluvmx` y publicar 5 videos con capítulos: qué es La Última Vuelta®, recorrido del Miguel E. Abed, diferencia entre modalidades, cómo funciona la brújula runluv®, qué llevar el día de la carrera. Insertar cada uno en su página con `VideoObject`.
5. `SportsEvent` completo por ficha (name, startDate ISO, location con Place y PostalAddress, organizer, offers en MXN) e `ItemList` en /eventos.
6. Sacar el `FAQPage` del root y generarlo solo en /faq desde `src/data/faq.ts`.
7. Crear /nosotros y completar Organization con `logo`, `founder`, `foundingDate` y `telephone`.
8. Renombrar imágenes con nombres semánticos, servirlas `immutable` y añadir `srcset`.
9. Usar siempre la forma compuesta "La Última Vuelta® de runluv" o "LUV®" —el término solo lo ocupa la gira de Daddy Yankee, que tiene artículo en Wikipedia— y acompañar "runluv" de un calificador ("runluv México", "runluv autódromos") para que Google deje de corregirlo a "runningluv".

---

### Perplexity AI — 9/100 (Débil)

| Criterio                                         | Obtenido | De  | Justificación resumida                                                                                                                                                          |
| ------------------------------------------------ | -------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Presencia activa en Reddit relevante             | 0        | 20  | Cero menciones. Reddit es el 46.7% de las citas de Perplexity: este cero es la mitad del canal de citación.                                                                     |
| Menciones en foros/comunidad                     | 0        | 10  | Ninguna plataforma. Cero backlinks, cero prensa. El término de marca ni siquiera es propio en los índices.                                                                      |
| Frescura del contenido (6 meses)                 | 5        | 10  | "Última actualización: 23 de junio de 2026" en /faq está dentro de ventana, pero es un string escrito a mano, es la única del sitio, y no hay `dateModified` en ningún JSON-LD. |
| Investigación/datos originales publicados        | 0        | 15  | Ninguna pieza propia. Las cifras de llms.txt son proyecciones sin fuente, y el único contenido cuantitativo del sitio es falso.                                                 |
| Contenido de YouTube con transcripciones         | 0        | 10  | No existe canal; el handle está ocupado por un tercero declarado como propio.                                                                                                   |
| Párrafos citables e independientes               | 4        | 10  | Dos bloques sí funcionan solos: el reglamento de La Última Vuelta en /la-carrera y la definición de marca de la portada. Todo lo demás falla como unidad citable.               |
| Validación de afirmaciones con múltiples fuentes | 0        | 10  | Ninguna afirmación cita fuente. Sin autoría, sin credenciales, sin página institucional. Y hay contradicciones internas (11 SEP vs 12 SEP 2027 en la misma página).             |
| Contenido que genera discusión                   | 0        | 10  | Sin backlinks, sin prensa, sin listado en agregadores, sin menciones. Dos de las páginas más compartibles por diseño son huérfanas.                                             |
| Presencia en Wikipedia/Wikidata                  | 0        | 5   | Verificado hoy: 0 en ambas APIs.                                                                                                                                                |

**Brechas principales:** Perplexity cita Reddit y datos originales por encima de todo, y el sitio no tiene ni lo uno ni lo otro. Es la plataforma donde menos ayuda el arreglo técnico y más pesa el trabajo de meses.

**Acciones concretas:**

1. Plan de Reddit: publicar en r/running, r/CDMX, r/Puebla, r/Monterrey (y r/RunningMexico si existe) un post de valor real —no promocional— con el reglamento completo de La Última Vuelta y enlace a /la-carrera. Sin un hilo real no hay vía de cita.
2. Antes de sembrar cualquier enlace, corregir canonical, llms.txt, sitemap y robots. Un enlace hacia una página con canonical a un host muerto no se indexa.
3. Despublicar /athletes y /elite-15 antes de que Perplexity pueda citarlas.
4. Primera pieza de datos originales propios: "Guía de los 5 autódromos de México para correr", con longitud de circuito, peralte, altitud y superficie por sede, en tabla. Es contenido que nadie más tiene y que Perplexity premia.
5. Preguntas de /faq como `<h3>` con `id`, y `FAQPage` real con las 58.
6. Rellenar con dato concreto las 25 respuestas condicionales.
7. Canal de YouTube con transcripción publicada como texto en el sitio (que es lo indexable).
8. `dateModified`/`datePublished` derivados del contenido, y "Actualizado el…" visible.
9. Atribuir con fuente y año las cifras de llms.txt, o marcarlas como proyección interna.
10. Alta en ahotu, marcate.com.mx, runmx, liebresmx y runera: son los dominios que Perplexity devuelve hoy para calendarios de carreras en México.

---

### ChatGPT Web Search — 5/100 (Débil)

| Criterio                                     | Obtenido | De  | Justificación resumida                                                                                                                                                                                                                                                 |
| -------------------------------------------- | -------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Artículo de Wikipedia existe y es correcto   | 0        | 20  | `totalhits: 0` en ES y EN. Wikipedia es el 47.9% de las citas de ChatGPT Web Search: la fuente dominante del canal está vacía.                                                                                                                                         |
| Entidad en Wikidata con 5+ propiedades       | 0        | 10  | `wbsearchentities` devuelve `search:[]`. Cero entidades.                                                                                                                                                                                                               |
| Cobertura del índice de Bing                 | 0        | 10  | 0 de 23 URLs públicas indexadas. Causa identificable: canonical a un host sin DNS.                                                                                                                                                                                     |
| Menciones en Reddit (positivas)              | 0        | 10  | Cero. Salvedad: la API nativa de Reddit quedó bloqueada por política de red; el cero viene de búsqueda web.                                                                                                                                                            |
| Canal de YouTube con contenido relevante     | 0        | 10  | No existe; el handle declarado pertenece a un tercero.                                                                                                                                                                                                                 |
| Backlinks autoritativos (.edu, .gov, prensa) | 0        | 15  | Cero en las tres categorías. El modelo B2G con gobiernos municipales hace alcanzable .gob.mx a futuro, pero hoy no existe.                                                                                                                                             |
| Consistencia de entidad entre plataformas    | 0        | 10  | Tres dominios declarados a la vez sobre un solo host; apex y www con 200 idéntico; 3 de 4 `sameAs` inválidos; email en el dominio muerto; fecha de Puebla contradictoria en la misma página; llms.txt llama "Endurance 4H" a lo que el sitio llama "Cada Paso Cuenta". |
| Exhaustividad del contenido (2000+ palabras) | 5        | 10  | Solo /faq supera el umbral (3,091 palabras). El resto queda muy por debajo, y las 5 fichas de evento están entre las más delgadas.                                                                                                                                     |
| Bing Webmaster Tools configurado             | 0        | 5   | Sin meta de verificación en ninguna de las 26 URLs; sitemap declarado en un host imposible de enviar.                                                                                                                                                                  |

**Brechas principales:** las dos fuentes que dominan este canal (Wikipedia y el índice de Bing) están ambas en cero, y una de ellas no tiene arreglo rápido por definición.

**Acciones concretas:**

1. Limpiar `sameAs` (empezando por el YouTube ajeno).
2. Canonical y og:url derivados de la ruta sobre www.runluv.run.
3. Corregir sitemap, robots y llms.txt; completar a 23 URLs.
4. Alta en Bing Webmaster Tools + IndexNow, después del canonical.
5. Fijar host canónico con 308 en Vercel.
6. Reservar `@runluvmx` en YouTube, X, LinkedIn, TikTok y Strava —todos verificados como libres— y crear la página de empresa en LinkedIn.
7. Despublicar /athletes y /elite-15.
8. Alta en agregadores de calendario mexicanos: primeros backlinks temáticos, y son fuentes que Bing indexa a fondo.
9. Ítem de Wikidata (P31 organización deportiva, P856 el sitio, P17 México, P571 fundación) cuando existan el dominio corregido y una fuente independiente.
10. `SportsEvent` por ficha y `FAQPage` solo en /faq.
11. Engordar las fichas de evento a más de 800 palabras y renderizar en SSR el contenido de /tu-nivel (hoy ~10 palabras netas) y /contacto (~43).
12. Primera nota de prensa firmada al anunciar sede y fecha de Puebla, y crear /nosotros.

---

## Plan de acción priorizado

Ordenado por relación impacto/esfuerzo, no por plataforma.

### Esta semana (arreglos que no requieren contenido nuevo)

| #   | Qué hacer                                                                                                                                                                                                                                              | Por qué                                                                                                                 | Beneficia a                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 1   | Decidir el dominio definitivo (runluv.run o levantar runluv.mx) y fijar el host canónico en Vercel: uno principal, el otro con redirect 308. Verificar: `curl -sSI https://runluv.run/` debe dar 308.                                                  | Hoy hay dos sitios equivalentes con 200 y ningún desempate. Todo lo demás depende de esta decisión de negocio.          | Todas                             |
| 2   | `SITE_URL = "https://www.runluv.run"` en `src/lib/seo.ts`; canonical y og:url derivados del pathname en `__root.tsx` (líneas 211 y 181); @id del JSON-LD sobre el host real (137-151). Verificar: `curl -s .../faq \| grep canonical` debe decir /faq. | Desbloquea las 26 URLs de una sola vez. Sin esto, ninguna otra acción produce resultado.                                | Todas                             |
| 3   | Quitar del `sameAs` el YouTube de RENNIE ROSE, el LinkedIn 404 y el X 404. Dejar el array vacío o solo con lo verificado.                                                                                                                              | Es una señal falsa de identidad, peor que la ausencia. Toma cinco minutos.                                              | Gemini, ChatGPT, Copilot          |
| 4   | Despublicar /athletes y /elite-15 (410 o noindex + salida del build). Revisar /ranking con la misma lupa.                                                                                                                                              | Contenido falso atribuido a la marca. Ambas son huérfanas: retirarlas no rompe navegación.                              | Todas                             |
| 5   | `sed` de runluv.mx a www.runluv.run en `public/sitemap.xml`, `robots.txt` y `llms.txt`; completar el sitemap a las 23 URLs públicas con lastmod real.                                                                                                  | Las tres vías de descubrimiento apuntan hoy a ninguna parte. Es literalmente buscar y reemplazar.                       | Todas                             |
| 6   | 404 real en `src/routes/$.tsx` (`notFound()` + status) y en el loader de `eventos.$eventId`, con `noindex, follow`. Añadir `Disallow: /admin, /dashboard, /auth/` y `noindex` en esas rutas.                                                           | Cierra el soft-404 infinito y saca del índice el panel de administración.                                               | AI Overviews, Copilot             |
| 7   | H1 único en /eventos, /preparacion, /gimnasios y /ranking; bajar "Navegación principal" a `aria-label` del `<nav>`.                                                                                                                                    | Cinco rutas no declaran de qué tratan, y el primer encabezado del documento es el menú en las 11 páginas.               | AI Overviews, Copilot             |
| 8   | Title y meta description propios en las 5 fichas de evento, /ranking, /athletes y /elite-15, construidos desde `events.ts`.                                                                                                                            | Ocho URLs comparten hoy el mismo título. Las fichas son las páginas con intención comercial real.                       | AI Overviews, Copilot             |
| 9   | Renderizar en SSR los valores reales de `StatsSection.tsx` (5/3/4/1) y animar desde ellos.                                                                                                                                                             | El HTML que reciben los crawlers dice "0 Ciudades, 0 Modalidades": contenido presente y falso, no ausente.              | Todas                             |
| 10  | Corregir la fecha de Puebla (11 SEP vs 12 SEP en la misma página) formateando en zona horaria de México; renombrar los slugs -2026 a -2027 con 301.                                                                                                    | Un extractor que lea el home obtiene dos fechas contradictorias del mismo evento y probablemente no cite ninguna.       | Todas                             |
| 11  | Envolver cada pregunta de /faq en `<h3>` dentro del acordeón, con `id` slug.                                                                                                                                                                           | Cambio de una línea por componente. Convierte 12 bloques difusos en 58 unidades citables.                               | AI Overviews, Perplexity, Copilot |
| 12  | Borrar el bloque `rewrites` de `vercel.json`.                                                                                                                                                                                                          | Hoy es un no-op, pero si cambia el preset de build colapsa las 26 URLs a un shell vacío sin que ningún test lo detecte. | Todas                             |
| 13  | Reservar `@runluvmx` (y variantes) en YouTube, X, LinkedIn, TikTok y Strava. Verificados libres hoy.                                                                                                                                                   | `@runluv` en YouTube ya se perdió. El resto se pierde igual si no se reserva.                                           | ChatGPT, Gemini, Copilot          |

### Este mes (contenido y cambios técnicos)

| #   | Qué hacer                                                                                                                                                                                                                                     | Por qué                                                                                                                                                                                       | Beneficia a                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 14  | Alta en Google Search Console y Bing Webmaster Tools, envío del sitemap corregido. Hacerlo después del punto 2.                                                                                                                               | Sin canonical corregido, el alta no produce indexación. Con él, es el disparador del rastreo.                                                                                                 | AI Overviews, Copilot, ChatGPT    |
| 15  | Implementar IndexNow: clave UUID en `public/`, POST a `api.indexnow.org` tras cada deploy.                                                                                                                                                    | 15 puntos de la rúbrica de Copilot, y el sitio tiene precios y fechas que cambian.                                                                                                            | Copilot, ChatGPT                  |
| 16  | Repartir el JSON-LD: Organization y WebSite en el root; WebPage por ruta con su url y name reales; `FAQPage` solo en /faq generado desde `faq.ts` con las 58 preguntas.                                                                       | El FAQPage de 6 preguntas repetido en /privacidad y /admin es marcado no representativo, expuesto a acción manual.                                                                            | Todas                             |
| 17  | `SportsEvent` en `eventos.$eventId.tsx`: name, startDate ISO, eventStatus, eventAttendanceMode, location (Place + PostalAddress del autódromo), organizer, offers (899/1,199 MXN). `ItemList` en /eventos.                                    | Un organizador de eventos sin Event schema no aparece en resultados de eventos ni responde "¿cuándo es la carrera en Puebla?".                                                                | Todas                             |
| 18  | Cuatro tablas HTML reales con `<caption>` y `<th scope>`: modalidades, calendario, precios por fase, niveles de club.                                                                                                                         | Cero tablas hoy. Los motores de respuesta citan tablas de forma desproporcionada porque eliminan la ambigüedad.                                                                               | AI Overviews, Copilot, Perplexity |
| 19  | Rellenar con dato concreto las 25 respuestas condicionales de `faq.ts`. Donde no haya decisión: "A agosto de 2026 runluv aún no define X; se publicará antes del 12 de junio de 2027".                                                        | Una respuesta sin dato no se cita nunca. Hay 58 preguntas bien elegidas y 25 desperdiciadas.                                                                                                  | Todas                             |
| 20  | Definiciones canónicas de los tres términos de marca, repetidas idénticas en /la-carrera, /faq y llms.txt. Usar la palabra "brújula" en /tu-nivel.                                                                                            | Son las únicas consultas que runluv puede ganar sin competencia, y hoy no hay una frase autosuficiente que un extractor pueda tomar.                                                          | Todas                             |
| 21  | Crear /nosotros con razón social, año de fundación, domicilio y fundadores; firmar /preparacion con el coach y su certificación; completar Organization con logo, founder, foundingDate y telephone.                                          | Para una marca sin historial ni cobertura, la transparencia sobre quién está detrás es la única palanca de autoridad disponible hoy.                                                          | AI Overviews, Gemini, Perplexity  |
| 22  | `dateModified`/`datePublished` derivados del contenido en cada WebPage; "Actualizado el…" visible; lastmod por página en el sitemap.                                                                                                          | El contenido es intrínsecamente temporal (temporada 2027-2028, Early Bird). Sin fecha, el motor prefiere fuentes fechadas.                                                                    | Perplexity, AI Overviews          |
| 23  | Llevar cada ficha de evento a 700-900 palabras (logística, accesos, categorías, precios, FAQ de sede) y renderizar en SSR el contenido de /tu-nivel y /contacto.                                                                              | Las páginas con más intención comercial son las más delgadas del sitio.                                                                                                                       | ChatGPT, AI Overviews, Copilot    |
| 24  | Reescribir `llms.txt` sobre el host correcto, usando "Cada Paso Cuenta" en todo el documento, con las definiciones canónicas, /faq, /preparacion, /gimnasios y las 5 URLs de evento, y la sección B2G separada del contenido para corredores. | Es el resumen que la marca le entrega a un modelo. Dos nombres para la misma modalidad le enseña que son cosas distintas.                                                                     | Todas                             |
| 25  | Alta manual de las 5 fechas en ahotu.com, marcate.com.mx, runmx.com, liebresmx.run, runera.mx y activamexico.com.                                                                                                                             | La acción de mayor retorno por esfuerzo de todo el informe: primeros backlinks temáticos y fuentes que los asistentes citan para calendarios de carreras en México. Solo después del punto 2. | Todas                             |
| 26  | Nombres semánticos en `/images/`, `cache-control: immutable`, variantes 400/800/1200 con `srcset`, recompresión a q75. Cabeceras de seguridad en `vercel.json`.                                                                               | 1,622 KB en el home sin caché ni srcset; nombres que son IDs de Unsplash sin una palabra clave.                                                                                               | Gemini, Copilot                   |

### Este trimestre (entidad, comunidad, presencia de plataforma)

| #   | Qué hacer                                                                                                                                                                                                                                                                                 | Por qué                                                                                                                                                                                                                                | Beneficia a                      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| 27  | Crear el canal de YouTube en `@runluvmx` y publicar 5 videos con capítulos: qué es La Última Vuelta®, recorrido del Miguel E. Abed, diferencia entre modalidades, la brújula runluv®, qué llevar el día de la carrera. Publicar la transcripción como texto en la página correspondiente. | Es el criterio de mayor peso de Gemini (20 puntos) y está en cero absoluto. El texto de la transcripción es lo que los crawlers indexan.                                                                                               | Gemini, Perplexity, AI Overviews |
| 28  | Publicar la primera pieza de investigación original: "Guía de los 5 autódromos de México para correr", con datos medibles por sede en formato tabla.                                                                                                                                      | Contenido que nadie más tiene. Es la forma más rápida de volverse fuente en lugar de competidor.                                                                                                                                       | Perplexity, AI Overviews, Gemini |
| 29  | Presencia real y no promocional en Reddit y en clubes de running locales, con contenido de valor (el reglamento, la guía de autódromos).                                                                                                                                                  | Reddit es el 46.7% de las citas de Perplexity. No se puede fabricar: se construye participando.                                                                                                                                        | Perplexity, ChatGPT              |
| 30  | Crear el ítem de Wikidata (P31, P856, P17, P571, P159) una vez corregido el dominio y con al menos una fuente independiente.                                                                                                                                                              | Wikidata acepta organizaciones sin artículo de Wikipedia. Es el ancla de entidad más barata disponible y la pieza que suele habilitar el panel de conocimiento.                                                                        | Gemini, ChatGPT, AI Overviews    |
| 31  | Primera nota de prensa firmada al anunciar sede y fecha de Puebla (Asdeporte, Récord, Mediotiempo, El Universal Deportes).                                                                                                                                                                | Sin cobertura secundaria independiente no hay ruta hacia Wikipedia ni hacia una entidad reconocible.                                                                                                                                   | ChatGPT, Gemini, AI Overviews    |
| 32  | Crear Google Business Profile solo si existe domicilio comercial verificable.                                                                                                                                                                                                             | Sin sede física no hay ficha; forzarlo produce una ficha rechazada.                                                                                                                                                                    | Gemini                           |
| 33  | Estrategia de desambiguación de marca sostenida: "runluv México", "runluv autódromos", "La Última Vuelta® de runluv" o "LUV®" en títulos, encabezados, schema y perfiles.                                                                                                                 | Los buscadores absorben "runluv" hacia "runningluv" (10 de 10 resultados) y "La Última Vuelta" hacia la gira de Daddy Yankee, que tiene artículo en Wikipedia. Son entidades establecidas ocupando los términos que la marca necesita. | Todas                            |

### Lo que no tiene arreglo rápido, dicho claramente

Conviene ser explícito para que nadie invierta esfuerzo donde no rinde:

- **Wikipedia no es alcanzable hoy, ni este trimestre.** Exige cobertura significativa en fuentes secundarias independientes, y no existe ninguna. Con cero eventos celebrados y primera carrera en septiembre de 2027, crear el artículo ahora terminaría en borrado rápido, lo que además deja un antecedente que dificulta el alta futura. La ruta correcta es prensa primero, artículo después de los eventos de 2027. Son 20 de 100 puntos de ChatGPT Web Search que van a seguir en cero por un buen rato, y está bien.
- **Reddit tampoco se fabrica.** Un post promocional de una marca sin eventos celebrados genera rechazo, no citas. Lo que sí funciona es aportar contenido de valor —el reglamento completo, la guía de autódromos— y dejar que la comunidad lo discuta. Eso lleva meses.
- **El panel de conocimiento de Google no es objetivo de esta fase.** Requiere entidad establecida, y hoy no hay base.
- **El top 10 orgánico tampoco es realista a corto plazo.** El 92% de las citas de AI Overviews viene de páginas ya en top 10; para una marca sin backlinks eso se construye con contenido y enlaces a lo largo de trimestres.

Lo que **sí** se gana esta semana: dejar de enviar señales rotas y falsas. Eso no sube el puntaje a 80, pero quita el techo de cero. Hoy, cualquier trabajo de contenido que se haga rinde exactamente nada porque el canonical lo anula. A partir del martes, rinde.

---

## Lo que no se pudo verificar

Estas son incógnitas reales, no supuestos favorables:

- **Google Search Console.** No hay acceso a la cuenta. No se puede confirmar cuántas URLs están indexadas hoy, si Google ya reportó "URL alternativa con etiqueta canónica adecuada", ni si el sitemap fue enviado alguna vez. Es la verificación pendiente de mayor valor y requiere que el cliente comparta el acceso.
- **Indexación en Google.** `google.com/search?q=site:runluv.run` devolvió CAPTCHA. La evidencia indirecta (cero en Bing, ninguna búsqueda por frase distintiva devuelve URLs del sitio) apunta a indexación nula o casi nula, pero no se puede afirmar un número.
- **Bing Webmaster Tools.** No hay acceso a la cuenta. La puntuación se asignó sobre evidencia externa (sin meta de verificación, sin archivo de autenticación, índice vacío), pero no se puede descartar un alta hecha y luego abandonada.
- **Titularidad de runluv.mx.** No resuelve por DNS, pero con curl no se distingue entre dominio nunca registrado, registrado sin zona DNS, o expirado. Un whois lo aclararía, y la decisión de negocio —conectar runluv.mx o abandonarlo a favor de runluv.run— debe tomarse antes de aplicar las correcciones.
- **Instagram @runluv.mx.** Único de los cuatro `sameAs` cuyo estado no se pudo determinar: curl devuelve el muro de login sin etiquetas og, y la sonda de HTTP 200 no sirve porque handles inventados de control también devuelven 200. Los otros tres están confirmados como rotos o ajenos.
- **LinkedIn.** Una de las verificaciones devolvió 404 con user-agent de navegador; otra devolvió 999 (bloqueo antibot, no concluyente). Conviene comprobación manual en navegador antes de asumir que no existe.
- **Menciones en Reddit.** La API nativa respondió "Blocked" por política de red y r/runningmexico devolvió 403, que no distingue entre "no existe" y "bloqueado". El cero proviene de búsqueda web con `site:reddit.com`, menos exhaustiva que la búsqueda nativa. Dado el cero absoluto en el resto de plataformas, es muy improbable que existan menciones, pero no está verificado de forma nativa.
- **Perfil de backlinks cuantitativo.** Sin Ahrefs, Semrush ni Majestic. El cero se basa en ausencia total de resultados en búsquedas web, lo cual detecta enlaces desde páginas indexadas pero no descartaría enlaces en páginas no indexadas.
- **Core Web Vitals de campo.** LCP, FCP e INP no se pudieron medir: el PerformanceObserver devolvió sin entradas porque `document.visibilityState` fue "hidden" en todas las ejecuciones. Se tienen proxies (TTFB 59-66 ms, DCL 129-150 ms, load 221-507 ms, CLS = 0), pero para cifras reales hay que usar PageSpeed Insights o CrUX; con una marca sin tráfico, CrUX probablemente no tendrá datos suficientes.
- **Emulación móvil real.** No se pudo redimensionar la ventana del navegador. El análisis móvil se hizo con un iframe de 390 px del mismo origen, que devolvió un layout responsive real (clientWidth 386) pero no reproduce el user-agent móvil, el DPR de un teléfono ni el rendimiento en CPU limitada.
- **Comportamiento real de los crawlers de IA.** Todas las peticiones salieron con el user-agent por defecto. Sin acceso a logs de servidor ni a analítica de Vercel, no se puede afirmar si GPTBot o ClaudeBot han visitado el sitio, pese a que robots.txt los permite.
- **Veracidad de los 6 clubes listados en /gimnasios** (Club Corredores CDMX, Monterrey Run Collective, Guadalajara Running Club, Puebla Runners, León Endurance Club, Bajío Performance): no se verificó si son organizaciones reales con acuerdo vigente o datos de relleno como los de /athletes. Si son ficticios, el hallazgo de veracidad se extiende a esa página.
- **Contenido de /ranking.** El HTML pesa 250,743 bytes con 37 imágenes, muy por encima del resto. No se verificó si contiene atletas ficticios equivalentes a los de /athletes. Merece revisión antes de dejarla indexable.
- **Datos servidos desde Supabase.** `packages/content/src/season.ts` indica que las fechas reales viven en una tabla gestionada desde el panel de administración y que el archivo estático es respaldo. Todo lo medido es lo que el servidor entregó hoy; no se verificó si el admin publica precios, fechas o cupos distintos.
- **Coherencia de los slugs 2026 para eventos de 2027.** No se pudo determinar si es un error de datos o una convención de temporada. Conviene confirmarlo con el equipo antes de generar `SportsEvent`: un `startDate` incorrecto en el marcado es peor que no tener marcado.
- **Registro de marca ante el IMPI.** El sitio usa ® en "runluv" y en "La Última Vuelta", pero no se verificó el registro. Relevante porque las colisiones con runningluv y con la gira de Daddy Yankee podrían tener implicaciones más allá del SEO.
- **Rutas no auditadas con el mismo detalle:** /afiliaciones, /voluntario, /checkout, /privacidad, /terminos y /cookies. Los conteos de encabezados, tablas y contraste de esas rutas no están medidos.
