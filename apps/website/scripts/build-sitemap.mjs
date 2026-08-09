/**
 * Genera public/sitemap.xml desde la base, antes de compilar.
 *
 * Antes era un archivo fijo con diez URLs y `lastmod` congelado en junio de 2026.
 * Eso tenía dos problemas: anunciaba páginas que el admin podía haber apagado (que
 * responden 404 y ensucian Search Console) y no incluía NINGUNA página de detalle
 * de evento, que son justo las que la gente busca por nombre de sede.
 *
 * Por qué en build y no en una ruta de servidor: esta versión de TanStack Start no
 * expone rutas de servidor, y montarlas por debajo con nitro sería más frágil que
 * el problema que resuelve. La consecuencia asumida: si se apaga una página después
 * de desplegar, el sitemap la sigue listando hasta el siguiente deploy. Google la
 * pedirá, recibirá un 404 con noindex y la retirará igual — el sitemap sugiere, no
 * obliga.
 *
 * Sin variables de entorno no falla: deja el sitemap que ya existe y avisa. Un
 * build no debe romperse porque la base no conteste.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url));
const SALIDA = join(AQUI, "..", "public", "sitemap.xml");
const SITIO = process.env.VITE_SITE_URL?.replace(/\/$/, "") || "https://www.runluv.run";

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_KEY;

/** Prioridad y frecuencia por página. Lo que no esté aquí usa el valor neutro. */
const PESO = {
  home: { priority: "1.0", changefreq: "weekly" },
  eventos: { priority: "0.9", changefreq: "weekly" },
  ranking: { priority: "0.8", changefreq: "weekly" },
  "la-carrera": { priority: "0.8", changefreq: "monthly" },
  campeonatos: { priority: "0.8", changefreq: "monthly" },
};
const NEUTRO = { priority: "0.6", changefreq: "monthly" };

/** Las legales no están en site_pages porque no se pueden apagar, pero sí se indexan. */
const FIJAS = ["/privacidad", "/terminos", "/cookies"];

async function leer(tabla, query) {
  const res = await fetch(`${url}/rest/v1/${tabla}?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${tabla}: HTTP ${res.status}`);
  return res.json();
}

function entrada(loc, fecha, peso) {
  return [
    "  <url>",
    `    <loc>${SITIO}${loc}</loc>`,
    `    <lastmod>${fecha}</lastmod>`,
    `    <changefreq>${peso.changefreq}</changefreq>`,
    `    <priority>${peso.priority}</priority>`,
    "  </url>",
  ].join("\n");
}

async function main() {
  if (!url || !key) {
    console.warn("[sitemap] sin VITE_SUPABASE_URL/KEY: se conserva el sitemap actual.");
    return;
  }

  const hoy = new Date().toISOString().slice(0, 10);

  const [paginas, eventos] = await Promise.all([
    leer("site_pages", "select=id,path,visible&visible=eq.true&order=sort_order"),
    // Solo carreras: el pase de temporada no tiene página propia que indexar.
    leer("events", "select=id,updated_at&kind=eq.race&order=date"),
  ]);

  const eventosVisible = paginas.some((p) => p.id === "eventos");

  const urls = [
    ...paginas.map((p) => entrada(p.path, hoy, PESO[p.id] ?? NEUTRO)),
    // El detalle de un evento cuelga de /eventos: si el listado está apagado, su
    // guard también los tumba, así que anunciarlos sería anunciar 404s.
    ...(eventosVisible
      ? eventos.map((e) =>
          entrada(`/eventos/${e.id}`, (e.updated_at ?? hoy).slice(0, 10), {
            priority: "0.7",
            changefreq: "weekly",
          }),
        )
      : []),
    ...FIJAS.map((p) => entrada(p, hoy, { priority: "0.3", changefreq: "yearly" })),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");

  await writeFile(SALIDA, xml, "utf8");
  console.log(
    `[sitemap] ${urls.length} URLs (${paginas.length} páginas, ` +
      `${eventosVisible ? eventos.length : 0} eventos, ${FIJAS.length} legales)`,
  );
}

main().catch((error) => {
  // Un sitemap desactualizado es un problema de SEO; un build roto es un problema
  // de negocio. Se avisa y se sigue.
  console.warn("[sitemap] no se pudo generar, se conserva el actual:", error.message);
});
