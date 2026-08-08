# Plan de backend runluv® — de mock a producción

> Estado actual: **hechas las fases 0, 1, 2, 3 y 6**, más el sistema de
> resultados (fuera del plan original). El panel `/admin` gestiona eventos,
> resultados, solicitudes, usuarios, secciones y métricas — sin un solo dato
> mock. Gimnasios, atletas, récords y FAQ también salieron de código.
>
> Lo que bloquea el negocio es la **Fase 4 (pagos)**: el checkout sigue siendo un
> `setTimeout` de 900 ms.
>
> Objetivo: conectar el backend real en el orden correcto.

Pasarela de pago elegida: **Stripe Payment Links / Checkout** (redirección hosteada,
sin formulario de tarjeta propio, sin PCI). MXN.

Proyecto Supabase: `nlhfbgyeyjfxhwthadpp`.

---

## Camino crítico

```
Fase 0  Migraciones aplicadas + env ✅ ─┐
Fase 1  Auth real (Supabase)        ✅  │ desbloquea todo
Fase 2  Eventos leídos desde DB     ✅  │
Fase 3  CRUD admin completo         ✅  │
Fase 4  Pagos Stripe + webhook        │ ← núcleo del negocio
Fase 5  Dashboard real (órdenes)      │
Fase 6  Formularios restantes     ✅  │
Fase 7  Analytics + visitas + perf    │
Fase 8  WhatsApp transaccional        ─┘ ← cuelga del webhook de la Fase 4
```

Las fases 7 y 8 se apoyan en piezas que ya existen (`lib/consent.ts`, `lib/analytics.ts`,
el webhook de Stripe) y son independientes entre sí.

---

## Fase 0 — Base de datos y entorno · ✅ hecha

**Qué:**

- Aplicar las cuatro migraciones existentes al proyecto Supabase: `0001_init.sql`,
  `0002_quiz_lead_capture.sql`, `0003_contact_messages.sql`, `0004_harden_is_admin.sql`.
  (Las tablas ya están escritas; falta confirmar que estén aplicadas.)
- Configurar `apps/website/.env` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY` reales
  (publishable key — es pública por diseño, la seguridad la da RLS).
- Asignar `app_metadata.role='admin'` a tu usuario en el dashboard de Supabase.

Las seis migraciones están aplicadas (`0001`…`0006`), `.env` tiene URL y key, y la
cuenta `francost15@gmail.com` ya trae `app_metadata.role = 'admin'`.

**Nota:** el claim viaja en el JWT, así que hay que **cerrar sesión y volver a
entrar** para que el panel funcione con una sesión emitida antes del cambio.

---

## Fase 1 — Autenticación real · ✅ hecha

`src/lib/auth.ts` ya corre sobre `supabase.auth`: `signInWithPassword`,
`signInWithOAuth`, `signOut`, `useSession()` sobre `onAuthStateChange`, e `isAdmin()`
leyendo `app_metadata.role` del JWT firmado por el servidor.

El gating de UI usa `getSession()` (lee la sesión cacheada, no revalida la firma). La
barrera real de autorización es el RLS: `public.is_admin()` lee el mismo claim del JWT
ya verificado, así que manipular `localStorage` deja ver el cascarón del panel pero
hace fallar cada query.

**Pendiente menor:** confirmar que el provider de Google esté configurado en el
dashboard de Supabase.

---

## Fase 2 — Eventos desde la base de datos · ✅ hecha

`src/lib/events.ts` lee de Supabase y mapea `snake_case` → `RunluvEvent`. Los
loaders SSR de TanStack alimentan `/`, `/eventos`, `/eventos/$eventId`,
`/campeonatos`, `/voluntario`, `/checkout` y `/dashboard`.

`data/events.ts` dejó de ser la fuente: la migración `0006` lo sembró en la base y
el array quedó **solo como respaldo** por si la DB no responde (sin env, proyecto
pausado, red caída) — así una caída no deja la home vacía.

**Verificado:** un evento insertado sólo en la base aparece server-rendered en las
cinco rutas públicas, y desaparece al borrarlo, sin tocar código ni desplegar.

---

## Fase 3 — CRUD admin · ✅ hecha

**Hecho — pestaña Eventos.** `EventsPanel` + `EventForm` (en
`components/sections/admin/`) hacen alta, edición, destacar, agotar/reabrir y
eliminar contra Supabase con la sesión del admin; el RLS es la autorización real.
El formulario cubre todos los campos, incluidos precios (`jsonb`), horarios y
**subida de imágenes** al bucket `event-images` de Storage.

Decisiones que conviene recordar:

- El **id es inmutable al editar**: es la URL pública y la FK de `orders`.
  Cambiarlo huerfanaría inscripciones.
- **Destacar es excluyente**, garantizado por un índice único parcial en la base y
  la RPC `set_featured_event()`, no por disciplina de la UI.
- Eliminar un evento con inscripciones lo **bloquea Postgres** (FK); el panel
  traduce el error en vez de mostrar el código.
- El **pase de temporada** es una fila más (`kind = 'season_pass'`) porque
  `orders.event_id` es FK a `events`: sin fila no se podría comprar. `kind` lo
  mantiene fuera de las listas públicas.

**Hecho — pestaña Secciones.** Tabla `site_sections` (migración `0007`) con
lectura pública y escritura admin. `routes/index.tsx` la consulta en su loader y
omite los bloques apagados, así que el interruptor cambia el home para todos los
visitantes al instante.

La lectura **falla abierto**: si la consulta se cae, el home se pinta completo.
Apagar secciones por un error de red convertiría un problema pasajero en una
portada en blanco.

**Hecho — pestañas Usuarios y Resumen.** Migración `0008`: las RPC
`admin_users()` y `admin_stats()`, ambas `security definer` con `search_path = ''`
y `revoke execute from public`. `auth.users` no se puede consultar desde el
navegador — PostgREST solo expone `public`, y esa tabla guarda hashes y tokens de
recuperación — así que la función comprueba `is_admin()` y devuelve solo las
columnas elegidas.

Inscripciones e ingresos cuentan **solo órdenes pagadas**: una `pending` es una
intención de compra, y contarla infla el número con el que se deciden cupos.
Quedan en 0 hasta la Fase 4.

---

## Fase 4 — Pagos con Stripe + webhook · ~2.5 días · 🔴 núcleo del negocio

Hoy el checkout es un formulario de tarjeta falso con `setTimeout` (`checkout.tsx:92`).
La tabla `orders` ya contempla `status`, `payment_provider`, `payment_ref`, `paid_at`.

**Qué (con Stripe Checkout / Payment Links, redirección hosteada):**

1. **Edge Function `create-checkout`** (Supabase): recibe evento/división/qty, crea la
   orden en `orders` con `status='pending'` (service key, bypassa RLS), crea una
   Stripe Checkout Session con `line_items` derivados del tier, y devuelve la URL.
2. **`checkout.tsx`**: quitar el formulario de tarjeta simulado (`checkout.tsx:86-89`,
   hoy un `setTimeout` de 900 ms). El paso "Pago" pasa a ser un botón "Pagar con
   Stripe" → redirige a la URL hosteada. Los datos (nombre, correo, teléfono) se
   capturan antes y viajan a la Edge Function. Capturar el **teléfono en E.164** aquí
   ya deja lista la Fase 8.
3. **Edge Function `stripe-webhook`**: verifica la firma, escucha
   `checkout.session.completed` → marca la orden `paid`, guarda `payment_ref` y `paid_at`.
4. **Página de retorno** `/checkout/success` y `/checkout/cancel` (Stripe redirige aquí).
   La confirmación real la da el webhook, no el navegador.
5. Secrets de Stripe como env de las Edge Functions (nunca en el front).

**Entregable:** cobro real, orden confirmada por webhook, boleto asociado al usuario.

**Dependencias:** Fases 1 y 2. Requiere cuenta Stripe (MXN) + Supabase Edge Functions
(hoy **no hay ninguna** — se crea el directorio `supabase/functions/`).

---

## Fase 5 — Dashboard real del corredor · ~1 día

Hoy `dashboard.tsx` muestra "0 sellos" y ningún historial (`dashboard.tsx:27,195`).

**Qué:**

- Leer las `orders` del usuario (RLS ya filtra "cada quien las suyas").
- Mostrar inscripciones y el **pasaporte "5 Circuitos"** desde la vista `passport`.
- Descarga/visualización del boleto por orden.

**Entregable:** el corredor ve lo que compró y su progreso real.

**Dependencias:** Fases 1 y 4.

---

## Fase 6 — Formularios restantes · ✅ hecha

Los tres persisten y se leen desde la pestaña **Solicitudes** del panel, con
estados (nuevo / leído / respondido / archivado) y contador de pendientes.
Migración `0009`: `volunteer_applications` y `gym_applications`.

Voluntariado y afiliaciones abrían un `mailto:`, que se pierde si el visitante
no tiene cliente de correo o cierra la ventana sin enviar; contacto ni siquiera
enviaba. Ahora **solo confirman si la base aceptó el registro**.

**Bug encontrado de paso:** `captureLead` usaba `upsert`, que PostgREST traduce a
`ON CONFLICT DO UPDATE` — eso exige policy de UPDATE, y `leads` no la tiene a
propósito para que nadie reescriba el origen de un lead ajeno. Fallaba siempre
con 42501. Ahora es un insert simple que tolera el duplicado.

**Pendiente opcional:** notificación por email al admin (Edge Function + Resend).

---

## Resultados y ranking · ✅ hecho (fuera del plan original)

El ranking corría sobre `data/results.ts`: datos de demo de **HYROX** — ocho
estaciones (SkiErg, Sled, Wall Balls), "2026 Stockholm", Hunter McIntyre. Nada
de eso corresponde a runluv, donde cada modalidad se gana distinto:

| Modalidad        | Se gana con          | Métrica                         |
| ---------------- | -------------------- | ------------------------------- |
| La Última Vuelta | ser el último en pie | vueltas + vuelta de eliminación |
| Cada Paso Cuenta | acumular más en 4 h  | distancia                       |
| 5K / 10K         | el menor tiempo      | tiempo de chip                  |

Migración `0011`: tabla `results` con las tres métricas como **columnas propias
y nulables** — en un jsonb no se podría ordenar el ranking en la base. El
detalle por vuelta sí va en jsonb, porque se muestra pero nunca se ordena.

**Importación por CSV** desde el panel, en dos pasos: subir → ver qué se
entendió → confirmar. La vista previa muestra el dato ya interpretado para que
un error se vea _antes_ de publicar. Reconoce encabezados en español con
acentos, comas dentro de comillas, CRLF de Excel y sinónimos por proveedor de
cronometraje; si el archivo no trae posiciones, las calcula según la modalidad.

Publicar **reemplaza** la división completa (`replace_results`, transacción
única): subir el archivo corregido es la forma natural de arreglar un resultado,
y ser aditivo dejaría duplicados a la primera corrección.

**Pendiente:** el ranking acumulado de temporada (hoy es por evento y división).

---

## Contenido editable · ✅ hecho (fuera del plan original)

Migración `0012`: `gyms`, `athletes`, `athlete_records`, `faq_categories` y
`faq_items`. Todas con el mismo patrón — lectura pública, escritura solo admin,
`active` para retirar sin borrar y `sort_order` para el orden de aparición. Se
editan desde la pestaña **Contenido** del panel.

- **Gimnasios**: los 6 del directorio quedaron sembrados.
- **FAQ**: `data/faq.ts` (58 preguntas) sigue como respaldo y el panel ofrece
  importarlo una sola vez. Así el FAQ nunca desaparece del sitio por un problema
  de base, y no hizo falta transcribir 28 KB de SQL.
- **Atletas: la tabla se dejó vacía a propósito.** Lo que había en
  `routes/athletes.tsx` eran atletas reales de HYROX — Hunter McIntyre, Tim
  Wenisch, Lauren Weeks, Linda Meier — presentados como atletas de runluv con
  récords de runluv. Migrarlos sería seguir publicando una afiliación que no
  existe, usando nombres de personas reales. La página ahora muestra un estado
  vacío hasta que se carguen atletas propios.

---

## Fase 7 — Analytics, visitas y rendimiento · ~1.5 días

Hoy `trackEvent` no envía nada (`analytics.ts:35`, `// TODO`), pero el andamiaje ya
está: varios eventos están instrumentados (`checkout_completed`, etc.) y
`loadAnalyticsScripts()` se dispara solo cuando `hasAnalyticsConsent()` da true, así que
el consentimiento ya está cableado. Falta elegir herramienta y conectar el envío.

### 7a — Herramienta de analytics

| Opción        | Cookies | ¿Requiere consentimiento? | Da ciudad |
| ------------- | :-----: | :-----------------------: | :-------: |
| **Plausible** |   no    |            no             |    sí     |
| PostHog       |   sí    |            sí             |    sí     |
| GA4           |   sí    |            sí             |    sí     |

Recomendado **Plausible**: cubre "de qué ciudades me visitan" sin cookies y sin
fricción legal. El banner de consentimiento ya existe igual, así que PostHog/GA4
también son viables si más adelante se necesita embudo o session replay.

### 7b — Registro de visitas y ubicación

Son **dos mecanismos distintos** y conviene no mezclarlos:

- **Geo por IP (servidor).** Ciudad/estado aproximados, sin prompt, sobre el 100% de
  los visitantes. En Vercel/Cloudflare viene en headers (`x-vercel-ip-city`,
  `cf-ipcountry`), costo cero. **Es lo que responde la pregunta de negocio.**
- **Geolocation API del navegador.** Coordenadas precisas, pero dispara el permiso
  nativo, exige HTTPS y la mayoría lo rechaza en un sitio de marketing.

**Regla:** geo por IP para analítica; el prompt del navegador **solo** dentro del
buscador de sedes, detrás de un botón explícito ("usar mi ubicación"). Nunca al cargar
la home — tira la conversión y entrena al usuario a negar todo.

### 7c — Cumplimiento (LFPDPPP)

No es opcional: IP, ubicación y comportamiento son datos personales. `/privacidad` y
`lib/consent.ts` ya existen; falta **declarar en el aviso** qué se recolecta, con qué
finalidad y por cuánto tiempo, y mantener el envío colgado del consentimiento.

### 7d — Rendimiento

- Auditar imágenes del hero y eventos (formato/tamaño; ya hay `.webp`).
- Revisar peso de `framer-motion` y lazy-load de secciones below-the-fold.
- Correr `vp check` + `vp test` + `npx react-doctor` y resolver hallazgos.
- Lighthouse/Core Web Vitals (INP) sobre las rutas SSR clave.

**Entregable:** métricas de negocio visibles, origen geográfico del tráfico y web
auditada.

**Dependencias:** ninguna dura. Los eventos de compra sólo tienen sentido tras la Fase 4.

---

## Fase 8 — WhatsApp transaccional · ~1.5 días + trámite Meta

Confirmar la inscripción por WhatsApp al terminar el pago.

**Proveedor:**

- **Cloud API de Meta directo** — la API no cuesta, se paga por conversación. Requiere
  Meta Business verificado y un **número dedicado** (no puede estar en un WhatsApp normal).
- **BSP (Twilio, 360dialog)** — se arranca en horas en vez de días, con margen encima.

**Tres restricciones que definen el diseño:**

1. **No se puede mandar texto libre.** Fuera de la ventana de 24 h desde que el usuario
   escribió, sólo plantillas pre-aprobadas por Meta. La confirmación de inscripción es
   categoría **utility**: barata y de aprobación directa. Promociones son **marketing**:
   más caras y con opt-in explícito.
2. **El disparador correcto es el webhook de Stripe**, no el submit del formulario.
   Enviar antes de que la orden pase a `paid` es cómo se termina confirmando
   inscripciones que nunca se pagaron.
3. **Falta capturar el teléfono con lada** (+52, formato E.164) y el consentimiento
   para contactar por ese canal.

**Qué:**

- Añadir `phone` (E.164) y `whatsapp_opt_in` al checkout y a `orders`.
- Plantilla utility aprobada: nombre, evento, sede, fecha, folio de orden.
- Extender la Edge Function `stripe-webhook` (Fase 4): al marcar `paid`, encolar el
  envío. **El envío no debe poder fallar el webhook** — si WhatsApp cae, la orden ya
  quedó pagada igual. Registrar el resultado y reintentar aparte.
- Guardar estado de entrega para soporte (`whatsapp_sent_at`, `whatsapp_error`).
- Secrets del proveedor como env de la Edge Function, nunca en el front.

**Entregable:** el corredor recibe su confirmación por WhatsApp segundos después de pagar.

**Dependencias:** Fase 4 (sin webhook no hay disparador confiable).

**Riesgos:** la verificación de Meta tarda días y **no está bajo nuestro control** —
conviene iniciar el trámite en paralelo, desde ya.

---

## Resumen de esfuerzo

| Fase  | Área                       | Estimación  | Bloqueante |
| ----- | -------------------------- | ----------- | :--------: |
| ~~0~~ | ~~DB + entorno~~           | ✅ hecha    |            |
| ~~1~~ | ~~Auth Supabase~~          | ✅ hecha    |            |
| ~~2~~ | ~~Eventos desde DB~~       | ✅ hecha    |            |
| 3     | CRUD admin (resto)         | 1 d         |            |
| 4     | Pagos Stripe + webhook     | 2.5 d       |     🔴     |
| 5     | Dashboard real             | 1 d         |            |
| 6     | Formularios                | 1 d         |            |
| 7     | Analytics + visitas + perf | 1.5 d       |            |
| 8     | WhatsApp transaccional     | 1.5 d\*     |            |
|       | **Total restante**         | **~6 días** |            |

\* más el trámite de verificación de Meta (días, fuera de nuestro control).

MVP transaccional mínimo (vender de verdad): ya sólo falta la **Fase 4** (~2.5 días).

Camino recomendado tras el MVP: **8** (WhatsApp, alto valor percibido y ya cuelga del
webhook) → **5** (dashboard) → **7** (analytics) → **6** (formularios).
