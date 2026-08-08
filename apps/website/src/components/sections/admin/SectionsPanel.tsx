/**
 * Interruptores de visibilidad, contra `site_pages` y `site_sections`.
 *
 * Se agrupa por página porque los dos niveles no son independientes: apagar la
 * página deja la URL en 404 y ningún bloque suyo se pinta. Por eso los
 * interruptores de bloque se deshabilitan cuando su página está apagada — dejarlos
 * activos sugeriría un efecto que no existe y haría dudar al admin de si el panel
 * guardó.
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
      toast.success(next ? `«${section.label}» visible` : `«${section.label}» oculta`);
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

  const hiddenPages = pages.filter((p) => !p.visible).length;

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <p className="text-sm text-white/50">
        Controla qué páginas se publican y qué bloques se muestran dentro de cada una. El cambio se
        aplica de inmediato para todos los visitantes. Al ocultar una página su dirección deja de
        existir: responde «página no encontrada» y desaparece del menú y del pie.
      </p>

      {pages.map((page) => {
        const blocks = sections.filter((s) => s.pageId === page.id);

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
                <span className="flex flex-col gap-0.5">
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
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold uppercase tracking-widest text-white">
                    {page.label}
                  </span>
                  <span className="text-xs text-white/40">{page.path}</span>
                </span>
                <span className="text-xs uppercase tracking-widest text-white/35">Siempre</span>
              </div>
            )}

            {blocks.length > 0 && (
              <div className={cn("flex flex-col gap-2 pl-5", !page.visible && "opacity-40")}>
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
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        s.visible ? "text-white" : "text-white/50",
                      )}
                    >
                      {s.label}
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
