-- runluv® — siembra el catálogo inicial de eventos
--
-- Traslada a la base lo que vivía en `apps/website/src/data/events.ts`. A partir
-- de aquí la fuente de verdad es esta tabla; el array de TypeScript queda solo
-- como respaldo por si la base no responde.
--
-- `on conflict do nothing` a propósito: correr esta migración de nuevo no debe
-- pisar lo que el admin haya editado desde el panel. Es una semilla, no un
-- sincronizador.
--
-- Las fechas salen de packages/content/src/season.ts (SEASON_EVENT_DATES). Si la
-- temporada se mueve, se mueve aquí — la constante ya no manda sobre el sitio.

insert into public.events (
  id, kind, name, city, venue, address, date, end_date, country,
  categories, prices, currency, image_url, tagline, about, description,
  spots_left, featured, maps_url
) values
(
  'puebla-2026', 'race', 'runluv® Puebla', 'Amozoc',
  'Autódromo Internacional Miguel E. Abed', 'Amozoc, Puebla',
  '2027-09-12', '2027-09-12', 'México',
  array['La Última Vuelta', 'Cada Paso Cuenta', '5K', '10K'],
  '[{"label":"Early Bird","price":899,"note":"Lugares limitados","available":true},
    {"label":"Regular","price":1199,"available":false}]'::jsonb,
  'MXN', '/images/1596460658047-1826d5921c56-1200x700.webp',
  'Puebla, ¡aquí arranca todo!',
  'runluv® llega al Autódromo Internacional Miguel E. Abed en Amozoc, Puebla. Un circuito de clase mundial convertido en escenario para corredores de todos los niveles.',
  array[
    'Siente la energía de correr sobre un circuito de clase mundial: el asfalto donde rugen los motores ahora es tuyo. Cada recta, cada curva del Autódromo Miguel E. Abed se convierte en tu pista.',
    'Esta es la primera parada de la temporada runluv®. Elige tu desafío — La Última Vuelta, Cada Paso Cuenta o 5K/10K — y vive un ambiente único, con música, comunidad y energía en cada bloque de salida, dentro y fuera de la pista.'
  ],
  120, true,
  'https://maps.google.com/?q=Autódromo+Internacional+Miguel+E.+Abed+Puebla'
),
(
  'guadalajara-2026', 'race', 'runluv® Guadalajara', 'Tlaquepaque',
  'Autódromo Hermanos Gallo', 'Tlaquepaque, Jalisco',
  '2027-10-10', '2027-10-10', 'México',
  array['La Última Vuelta', 'Cada Paso Cuenta', '5K', '10K'],
  '[{"label":"Early Bird","price":899,"note":"Lugares limitados","available":true},
    {"label":"Regular","price":1199,"available":false}]'::jsonb,
  'MXN', '/images/1526676537331-7747bf8278fc-1200x700.webp',
  'Guadalajara, ¡la perla también corre!',
  'El Autódromo Hermanos Gallo en Tlaquepaque se transforma en el escenario del primer evento runluv® en la Zona Metropolitana de Guadalajara.',
  array[
    'El Autódromo Hermanos Gallo abre sus puertas para la primera edición runluv® en la Zona Metropolitana de Guadalajara. Un circuito con historia, ahora al ritmo de tus pasos.',
    'Trae a tu crew, elige tu desafío y vive la fiesta tapatía del running: bloques de salida con energía, zonas para espectadores y una comunidad que no deja de empujar.'
  ],
  200, false,
  'https://maps.google.com/?q=Autódromo+Hermanos+Gallo+Tlaquepaque'
),
(
  'leon-2026', 'race', 'runluv® León', 'León',
  'Autódromo de León', 'León, Guanajuato',
  '2027-11-07', '2027-11-07', 'México',
  array['La Última Vuelta', 'Cada Paso Cuenta', '5K', '10K'],
  '[{"label":"Early Bird","price":899,"note":"Lugares limitados","available":true},
    {"label":"Regular","price":1199,"available":false}]'::jsonb,
  'MXN', '/images/1556764420-e37ef4cdfa5c-1200x700.webp',
  'León, ¡el Bajío ruge!',
  'runluv® llega a León, Guanajuato. El Autódromo de León ofrece un circuito único para descubrir hasta dónde eres capaz de llegar.',
  array[
    'El Autódromo de León se transforma en pista de corredores por un día. Un trazado rápido y plano, ideal para buscar tu marca personal o sobrevivir una vuelta más en La Última Vuelta.',
    'Ya sea tu primera carrera o tu revancha de la temporada, aquí descubres hasta dónde eres capaz de llegar — con toda la comunidad runluv® empujándote en cada kilómetro.'
  ],
  180, false,
  'https://maps.google.com/?q=Autódromo+de+León'
),
(
  'monterrey-2026', 'race', 'runluv® Monterrey', 'Apodaca',
  'Autódromo Monterrey', 'Apodaca, Nuevo León',
  '2027-11-28', '2027-11-28', 'México',
  array['La Última Vuelta', 'Cada Paso Cuenta', '5K', '10K'],
  '[{"label":"Early Bird","price":899,"note":"Lugares limitados","available":true},
    {"label":"Regular","price":1199,"available":false}]'::jsonb,
  'MXN', '/images/1532444458054-01a7dd3e9fca-1200x700.webp',
  'Monterrey, ¡el norte corre fuerte!',
  'El Autódromo Monterrey en Apodaca recibe a runluv®. La competencia de resistencia más emocionante llega al norte de México.',
  array[
    'El Autódromo Monterrey recibe la última parada clasificatoria de la temporada. El carácter regio se nota: aquí se corre con todo, hasta el final.',
    'Cierra tu temporada con la comunidad más intensa del país — cada bloque de salida es una fiesta y cada meta cruzada, un boleto rumbo a la gran final en CDMX.'
  ],
  250, false,
  'https://maps.google.com/?q=Autódromo+Monterrey+Apodaca'
),
(
  'cdmx-2027', 'race', 'runluv® Ciudad de México', 'Iztacalco',
  'Autódromo Hermanos Rodríguez', 'Iztacalco, Ciudad de México',
  '2028-02-13', '2028-02-13', 'México',
  array['La Última Vuelta', 'Cada Paso Cuenta', '5K', '10K', 'LUV Pro'],
  '[{"label":"Early Bird","price":899,"note":"Lugares limitados","available":true},
    {"label":"Regular","price":1299,"available":false}]'::jsonb,
  'MXN', '/images/1532444458054-01a7dd3e9fca-1200x700.webp',
  'CDMX, ¡la gran final!',
  'El evento más esperado de la temporada. El Autódromo Hermanos Rodríguez, uno de los circuitos más icónicos del mundo, se convierte en el escenario de la experiencia runluv® más grande de México.',
  array[
    'El Autódromo Hermanos Rodríguez — uno de los circuitos más icónicos del mundo — se convierte en el escenario de la experiencia runluv® más grande de México. Correr donde corre la Fórmula 1 no se olvida.',
    'Es el cierre de temporada: los mejores de cada ciudad, la categoría LUV Pro en su máxima expresión y una fiesta de running como no has vivido. Si solo vas a correr una este año, es esta.'
  ],
  400, false,
  'https://maps.google.com/?q=Autódromo+Hermanos+Rodríguez+CDMX'
),
-- El pase de temporada no es una parada del calendario, pero necesita existir
-- como fila: orders.event_id es FK a events(id) y el pase se compra igual que
-- una inscripción. kind = 'season_pass' lo mantiene fuera de las listas públicas.
(
  'pase-temporada-2026', 'season_pass', 'Pase de Temporada runluv®', '5 ciudades',
  'Las 5 paradas de la temporada', null,
  '2027-09-12', null, 'México',
  '{}',
  '[{"label":"Pase de Temporada","price":3799,"note":"Ahorra vs. 5 inscripciones","available":true}]'::jsonb,
  'MXN', null,
  'Una inscripción. Los 5 autódromos. Un ranking.',
  null, null,
  null, false, null
)
on conflict (id) do nothing;
