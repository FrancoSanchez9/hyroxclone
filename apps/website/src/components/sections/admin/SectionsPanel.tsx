/**
 * Interruptores de visibilidad, contra `site_pages` y `site_sections`.
 *
 * Se agrupa por página porque los dos niveles no son independientes: apagar la
 * página deja la URL en 404 y ningún bloque suyo se pinta. Por eso los
 * interruptores de bloque se deshabilitan cuando su página está apagada — dejarlos
 * activos sugeriría un efecto que no existe y haría dudar al admin de si el panel
 * guardó.
 *
 * La jerarquía visual y los rótulos ("PÁGINA · sale del menú" contra "BLOQUES ·
 * el menú no se toca") no son adorno: hay un bloque del home con id 'eventos' y
 * etiqueta «Próximas carreras» y además una página 'eventos', y el admin apagó el
 * bloque esperando que el enlace del menú desapareciera. Por eso cada bloque
 * muestra también su id: dos cosas distintas que se leen parecido tienen que verse
 * distintas.
 *
 * El toggle es optimista — se pinta antes de que la base confirme — porque de
 * otro modo el interruptor se sentiría roto durante el viaje de red. Si la
 * escritura falla, se revierte y se avisa: el estado visible siempre termina
 * coincidiendo con lo que guardó la base.
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { DbError } from "@/lib/db";
import { listPages, setPageVisible, type SitePage } from "@/lib/site-pages";
import { listSections, setSectionVisible, type SiteSection } from "@/lib/site-sections";
import { cn } from "@/lib/utils";
import { ACCENT_INK } from "@/lib/theme";

function Switch({ on }: { on: boolean }) {
  return (
    <span
      className="relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200"
      style={{
        background: on ? ACCENT_INK : "color-mix(in srgb, var(--color-white) 15%, transparent)",
      }}
      aria-hidden="true"
    >
      <span
        className="absolute top-0.5 h-5 w-5 rounded-full bg-black transition-transform duration-200 ease-out-strong"
        style={{ transform: on ? "translateX(1.45rem)" : "translateX(0.125rem)" }}
      />
    </span>
  );
}

export function SectionsPanel() {
  const [pages, setPages] = useState<SitePage[]>([]);
  const [sections, setSections] = useState<SiteSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextPages, nextSections] = await Promise.all([listPages(), listSections()]);
      setPages(nextPages);
      setSections(nextSections);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la configuración.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const togglePage = async (page: SitePage) => {
    const next = !page.visible;
    setBusy(page.id);
    setPages((list) => list.map((p) => (p.id === page.id ? { ...p, visible: next } : p)));

    try {
      await setPageVisible(page.id, next);
      toast.success(
        next ? `«${page.label}» publicada` : `«${page.label}» oculta (su URL devuelve 404)`,
      );
    } catch (e) {
      setPages((list) => list.map((p) => (p.id === page.id ? { ...p, visible: page.visible } : p)));
      toast.error(e instanceof DbError ? e.message : "No se pudo guardar el cambio.");
    } finally {
      setBusy(null);
    }
  };

  const toggleSection = async (section: SiteSection) => {
    const next = !section.visible;
    setBusy(section.id);
    setSections((list) => list.map((s) => (s.id === section.id ? { ...s, visible: next } : s)));

    try {
      await setSectionVisible(section.id, next);

      // Apagar el último bloque encendido oculta la página entera (ver
      // applyBlankPages en lib/site-pages). Es el único caso en que tocar un
      // bloque cambia el menú, así que se dice en voz alta en vez de dejar que el
      // admin lo descubra visitando el sitio.
      const others = sections.filter((s) => s.pageId === section.pageId && s.id !== section.id);
      const page = pages.find((p) => p.id === section.pageId);
      const leavesPageBlank = !next && !others.some((s) => s.visible);

      if (leavesPageBlank && page?.canHide) {
        toast.warning(
          `«${section.label}» oculta. Era el último bloque: «${page.label}» ya no aparece en el sitio.`,
        );
      } else if (leavesPageBlank) {
        toast.warning(
          `«${section.label}» oculta. Era el último bloque: «${page?.label ?? section.pageId}» queda en blanco.`,
        );
      } else {
        toast.success(
          next
            ? `Bloque «${section.label}» visible`
            : `Bloque «${section.label}» oculto (el menú no cambia)`,
        );
      }
    } catch (e) {
      setSections((list) =>
        list.map((s) => (s.id === section.id ? { ...s, visible: section.visible } : s)),
      );
      toast.error(e instanceof DbError ? e.message : "No se pudo guardar el cambio.");
    } finally {
      setBusy(null);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-start gap-4 border border-red-500/30 bg-red-500/5 p-6">
        <p className="flex items-center gap-2 text-sm text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:border-white/50 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reintentar
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 border border-white/10 p-8 text-sm text-white/50">
        <Loader2 className="h-4 w-4 animate-spin" />
        Cargando secciones…
      </div>
    );
  }

  // Cuenta lo que el visitante NO puede alcanzar, que incluye las páginas que
  // quedaron sin bloques aunque su interruptor siga encendido.
  const hiddenPages = pages.filter((p) => {
    if (!p.canHide) return false;
    if (!p.visible) return true;
    const blocks = sections.filter((s) => s.pageId === p.id);
    return blocks.length > 0 && !blocks.some((s) => s.visible);
  }).length;

  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <div className="flex flex-col gap-4 border border-white/15 bg-white/[0.04] p-5">
        <p className="text-sm text-white/60">
          Aquí hay dos niveles distintos y conviene no confundirlos. El cambio se aplica de
          inmediato para todos los visitantes.
        </p>
        <ul className="flex flex-col gap-3 text-sm">
          <li className="flex flex-col gap-0.5">
            <span className="text-xs font-bold uppercase tracking-widest text-white">
              Interruptor de página
            </span>
            <span className="text-white/50">
              Saca la página del menú y del pie, y su dirección responde «página no encontrada».
            </span>
          </li>
          <li className="flex flex-col gap-0.5">
            <span className="text-xs font-bold uppercase tracking-widest text-white/70">
              Interruptores de bloque
            </span>
            <span className="text-white/50">
              Sólo quitan ese trozo de contenido dentro de la página. El menú no cambia — salvo que
              apagues todos los bloques de una página: sin nada que mostrar, la página se oculta
              también.
            </span>
          </li>
        </ul>
      </div>

      {pages.map((page) => {
        const blocks = sections.filter((s) => s.pageId === page.id);
        // Página encendida pero sin un solo bloque: en el sitio no aparece. Se
        // avisa aquí porque el interruptor de arriba sigue en «sí» y sin este
        // texto la contradicción parece un bug del panel.
        const blank = page.visible && blocks.length > 0 && !blocks.some((s) => s.visible);

        return (
          <section key={page.id} className="flex flex-col gap-2">
            {/* Interruptor de página. Se omite cuando canHide es false ('home'):
                apagar la portada dejaría el sitio entero en 404. */}
            {page.canHide ? (
              <button
                type="button"
                role="switch"
                aria-checked={page.visible}
                disabled={busy === page.id}
                onClick={() => void togglePage(page)}
                className="flex items-center justify-between border border-white/15 bg-white/[0.06] px-5 py-4 text-left transition-colors duration-150 hover:border-white/30 active:scale-[0.99] disabled:opacity-60"
              >
                <span className="flex flex-col gap-1">
                  <span className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-white/35">
                    Página · sale del menú
                  </span>
                  <span
                    className={cn(
                      "text-sm font-bold uppercase tracking-widest",
                      page.visible ? "text-white" : "text-white/45",
                    )}
                  >
                    {page.label}
                  </span>
                  <span className="text-xs text-white/40">{page.path}</span>
                </span>
                <Switch on={page.visible} />
              </button>
            ) : (
              <div className="flex items-center justify-between border border-white/15 bg-white/[0.06] px-5 py-4">
                <span className="flex flex-col gap-1">
                  <span className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-white/35">
                    Página
                  </span>
                  <span className="text-sm font-bold uppercase tracking-widest text-white">
                    {page.label}
                  </span>
                  <span className="text-xs text-white/40">{page.path}</span>
                </span>
                <span className="text-xs uppercase tracking-widest text-white/35">Siempre</span>
              </div>
            )}

            {blank && (
              <p className="flex items-start gap-2 border border-amber-400/30 bg-amber-400/5 px-5 py-3 text-xs text-amber-200/90">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {page.canHide
                  ? "Todos sus bloques están apagados, así que no queda nada que mostrar: la página está fuera del menú y su dirección responde «página no encontrada». Enciende un bloque para devolverla."
                  : "Todos sus bloques están apagados. El inicio no se puede ocultar, así que la portada se ve vacía. Enciende al menos un bloque."}
              </p>
            )}

            {blocks.length > 0 && (
              <div className={cn("flex flex-col gap-2 pl-5", !page.visible && "opacity-40")}>
                {/* Rótulo explícito: sin él, un bloque llamado «Próximas carreras»
                    con id 'eventos' se confunde con la página «Eventos». */}
                <p className="pt-1 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-white/35">
                  Bloques dentro de {page.path} · el menú no cambia
                </p>
                {blocks.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="switch"
                    aria-checked={s.visible}
                    // Con la página apagada ningún bloque se pinta: el interruptor
                    // no cambiaría nada visible y sólo confundiría.
                    disabled={busy === s.id || !page.visible}
                    onClick={() => void toggleSection(s)}
                    className="flex items-center justify-between border border-white/10 bg-white/[0.03] px-5 py-3 text-left transition-colors duration-150 hover:border-white/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex flex-col gap-0.5">
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          s.visible ? "text-white" : "text-white/50",
                        )}
                      >
                        {s.label}
                      </span>
                      <span className="font-mono text-[0.65rem] text-white/30">{s.id}</span>
                    </span>
                    <Switch on={s.visible} />
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {hiddenPages > 0 && (
        <p className="text-xs text-white/40">
          {hiddenPages} {hiddenPages === 1 ? "página oculta" : "páginas ocultas"} en el sitio.
        </p>
      )}
    </div>
  );
}
