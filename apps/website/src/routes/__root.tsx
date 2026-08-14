import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import { RootLayout } from "@/components/layout/RootLayout";
import { getPageVisibility } from "@/lib/site-pages";
// Único lugar que se queda con la constante en vez de derivar la temporada de la base:
// la ruta raíz no tiene loader y su head se evalúa en cada request de cada ruta, así que
// una lectura a Supabase aquí quedaría en el camino crítico del SSR de todo el sitio
// para un texto de meta/JSON-LD que cambia una vez por temporada.
import { SEASON_NAME, SEASON_START_YEAR } from "@/data/season";
// Las cifras de temporada (paradas, modalidades) salen de un solo lugar. El módulo
// no importa nada, justamente para poder consumirse desde aquí sin arrastrar
// `packages/content` a un ciclo de chunks ni trabajo al SSR de todas las rutas.
import {
  QUALIFYING_STOPS,
  RACE_FORMAT_COUNT,
  RACE_FORMATS_SENTENCE,
  SEASON_STOPS,
} from "@/data/season-facts";
import "@/globals.css";

// JSON-LD structured data — moved here from the old index.html so it ships in the
// SSR'd <head> of every route. Kept as plain objects and serialized inline below.
const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://www.runluv.run/#organization",
  name: "runluv",
  legalName: "runluv®",
  url: "https://www.runluv.run",
  description: `Experiencia mexicana de running que transforma los autódromos en pistas para corredores de todos los niveles. Modalidades ${RACE_FORMATS_SENTENCE} en Puebla, Guadalajara, León, Monterrey y Ciudad de México.`,
  slogan: "Resiste hasta el final",
  address: { "@type": "PostalAddress", addressCountry: "MX" },
  contactPoint: {
    "@type": "ContactPoint",
    email: "contacto@runluv.run",
    contactType: "sales",
    areaServed: "MX",
    availableLanguage: "Spanish",
  },
  areaServed: { "@type": "Country", name: "México" },
  knowsAbout: [
    "eventos deportivos en autódromos",
    "carreras de running en México",
    "turismo deportivo",
    "desarrollo económico urbano mediante eventos",
    "colaboración público-privada en eventos deportivos",
  ],
  // sameAs es como los buscadores vinculan identidades: declarar aquí un perfil
  // ajeno le dice a Google que ese contenido pertenece a la marca. Se retiraron dos:
  // youtube.com/@runluv es el canal de otra persona (RENNIE ROSE) y
  // twitter.com/runluvmx devuelve 404. Volver a agregarlos SOLO cuando existan y se
  // haya verificado que son de runluv.
  sameAs: ["https://www.instagram.com/runluv.mx"],
};

const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://www.runluv.run/#website",
  name: "runluv®",
  url: "https://www.runluv.run",
  publisher: { "@id": "https://www.runluv.run/#organization" },
  inLanguage: "es-MX",
};

/**
 * Función y no constante: evaluarlo al cargar el módulo rompía el build de
 * producción. Rolldown parte este archivo y packages/content en dos chunks que se
 * importan mutuamente, y al construir la plantilla `SEASON_NAME` todavía era
 * undefined — `.toLowerCase()` sobre undefined tumbaba el servidor entero con un
 * 500 en TODAS las rutas. Diferir la evaluación al render lo evita.
 */
const faqSchema = () => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": "https://www.runluv.run/#faq",
  mainEntity: [
    {
      "@type": "Question",
      name: "¿Qué es runluv®?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "runluv® es una experiencia de running que transforma los autódromos en escenarios donde corredores de todos los niveles descubren hasta dónde son capaces de llegar. Cada evento reúne competencia, resistencia y un ambiente diseñado para convivir, disfrutar y celebrar cada kilómetro.",
      },
    },
    {
      "@type": "Question",
      name: "¿Quién puede participar en runluv®?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Todos. runluv® está diseñado para corredores de distintos niveles: desde quienes están por vivir su primer 5K hasta quienes buscan un desafío de resistencia más exigente. No necesitas ser atleta profesional ni clasificarte previamente.",
      },
    },
    {
      "@type": "Question",
      name: "¿Qué modalidades existen en runluv®?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `En cada parada hay ${RACE_FORMAT_COUNT} modalidades: La Última Vuelta (resistencia con eliminación progresiva: completa cada vuelta antes del tiempo límite o quedas eliminado), Cada Paso Cuenta (máxima distancia acumulada en 4 horas) y las carreras tradicionales de 5K y 10K. La Gran Final suma una quinta, LUV Pro, para corredores de nivel competitivo. Dentro de cada modalidad se compite en categorías: Individual Open, Individual Pro, Doubles y Teams en las de resistencia, y por rango de edad en 5K y 10K.`,
      },
    },
    {
      "@type": "Question",
      name: "¿Qué es La Última Vuelta?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Es el desafío más representativo de runluv®: una carrera continua en circuito cerrado de 3 a 5 km donde cada vuelta debe completarse dentro de un tiempo máximo. Quien excede el tiempo queda eliminado. Gana el último corredor que logra mantenerse en competencia.",
      },
    },
    {
      "@type": "Question",
      name: "¿Cuándo y dónde son los eventos runluv®?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `La ${SEASON_NAME.toLowerCase()} de runluv® son ${SEASON_STOPS} paradas e inicia en ${SEASON_START_YEAR}: ${QUALIFYING_STOPS} sedes clasificatorias en los autódromos de Puebla, Guadalajara, León y Monterrey, y la Gran Final en el Autódromo Hermanos Rodríguez de la Ciudad de México.`,
      },
    },
    {
      "@type": "Question",
      name: "¿Qué significa 'Resiste hasta el final'?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Es la filosofía de runluv®. Significa seguir cuando aparece el cansancio, administrar tu energía, confiar en tu preparación y recordar que cada llegada marca el inicio del siguiente desafío.",
      },
    },
  ],
});

const WEBPAGE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://www.runluv.run/#webpage",
  name: "runluv® — Corre los autódromos de México y descubre tu límite",
  url: "https://www.runluv.run",
  isPartOf: { "@id": "https://www.runluv.run/#website" },
  about: { "@id": "https://www.runluv.run/#organization" },
  inLanguage: "es-MX",
};

// The document shell rendered by SSR and hydrated by client.tsx (hydrateRoot(document, ...)).
function RootDocument() {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/*
          Resuelve el tema antes del primer paint: es lo único que evita el parpadeo,
          por eso va inline y síncrono en el head y no en un módulo. Tres estados de
          preferencia, no dos:
            "light" / "dark" → se estampa el valor guardado tal cual;
            "system"         → se consulta prefers-color-scheme aquí mismo, en el
                               mismo tick, así que tampoco parpadea;
            ausente          → no se estampa nada y manda el dark-first del CSS,
                               que es el comportamiento que el sitio ya tenía.
          Los valores desconocidos caen en "ausente" a propósito: un localStorage
          corrupto no debe poder pintar el sitio de un tema inexistente.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("rl-theme");if(t==="system")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_SCHEMA) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_SCHEMA) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBPAGE_SCHEMA) }}
        />
      </head>
      <body>
        <RootLayout />
        <Scripts />
        <Analytics />
      </body>
    </html>
  );
}

export const Route = createRootRoute({
  // La visibilidad de páginas se lee aquí y no en cada ruta porque la Navbar y el
  // Footer viven en RootLayout, fuera de cualquier ruta, y no tienen loader propio.
  // Además los datos del loader del root se serializan al cliente: al hidratar, la
  // navegación ya se pinta filtrada sin una segunda consulta desde el navegador.
  loader: async () => ({ pages: await getPageVisibility() }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { title: "runluv® — Corre los autódromos de México y descubre tu límite" },
      {
        name: "description",
        content: `runluv® transforma los autódromos de México en pistas para corredores. Elige tu reto — ${RACE_FORMATS_SENTENCE} — y vive la ${SEASON_NAME.toLowerCase()} en ${SEASON_STOPS} paradas: Puebla, Guadalajara, León, Monterrey y la Gran Final en CDMX.`,
      },
      { name: "robots", content: "index, follow, max-snippet:-1, max-image-preview:large" },
      // Open Graph — og:url / og:image / twitter:image apuntan temporalmente a
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://www.runluv.run/" },
      { property: "og:site_name", content: "runluv®" },
      { property: "og:locale", content: "es_MX" },
      {
        property: "og:title",
        content: "runluv® — Corre los autódromos de México y descubre tu límite",
      },
      {
        property: "og:description",
        content: `Running sobre los autódromos de México. Elige tu reto — ${RACE_FORMATS_SENTENCE} — y vive la ${SEASON_NAME.toLowerCase()} con la Gran Final en el Autódromo Hermanos Rodríguez.`,
      },
      { property: "og:image", content: "https://www.runluv.run/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "runluv® — Running sobre los autódromos de México" },
      // Twitter / X Card
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@runluvmx" },
      {
        name: "twitter:title",
        content: "runluv® — Corre los autódromos de México y descubre tu límite",
      },
      {
        name: "twitter:description",
        content: `Running sobre los autódromos de México. Elige tu reto y vive la ${SEASON_NAME.toLowerCase()}. Resiste hasta el final.`,
      },
      { name: "twitter:image", content: "https://www.runluv.run/og-image.jpg" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "canonical", href: "https://www.runluv.run/" },
      // Fonts — self-hosted. El preload adelanta la petición; la ausencia de salto
      // la garantizan las métricas de fallback declaradas en globals.css.
      {
        rel: "preload",
        href: "/fonts/big-shoulders-display-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/inter-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
  }),
  component: RootDocument,
});
