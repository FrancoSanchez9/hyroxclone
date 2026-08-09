/**
 * Podio del acumulado de temporada.
 *
 * Se crea aparte en vez de generalizar `RankingPodium` porque aquel recibe
 * `RaceResult` —una marca de un evento— y aquí la métrica es un total de puntos.
 * Los tres primeros salen del orden que ya trae la RPC, no de la columna `rank`,
 * que en el acumulado no existe.
 */
import type { SeasonStanding } from "@/lib/results";
import { PodiumCard, PodiumMobileList, type PodiumEntry } from "./PodiumCard";

export function SeasonPodium({ top3, season }: { top3: SeasonStanding[]; season: string }) {
  if (top3.length < 3) return null;

  const card = (s: SeasonStanding, pos: number): PodiumEntry => ({
    rank: pos,
    name: s.name,
    metric: `${s.totalPoints} pts`,
    // El acumulado cruza sedes y el corredor puede traer nacionalidad distinta
    // por parada, así que aquí no se muestra bandera.
    nationality: null,
  });

  // El DOM va 1-2-3; el 2-1-3 de los escalones es sólo orden visual.
  const entries = [card(top3[0], 1), card(top3[1], 2), card(top3[2], 3)];

  return (
    <section
      aria-label={`Podio del acumulado de la temporada ${season}`}
      style={{ borderBottom: "1px solid color-mix(in srgb, var(--color-white) 6%, transparent)" }}
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8">
        <h2 className="mb-6 text-center text-xs font-bold tracking-widest text-white/70 uppercase md:mb-10">
          Temporada {season} · Acumulado
        </h2>
        <div className="hidden items-end justify-center md:flex">
          <PodiumCard r={entries[0]} stepH={156} isWinner className="order-2" />
          <PodiumCard r={entries[1]} stepH={112} className="order-1" />
          <PodiumCard r={entries[2]} stepH={80} className="order-3" />
        </div>
        <PodiumMobileList entries={entries} />
      </div>
    </section>
  );
}
