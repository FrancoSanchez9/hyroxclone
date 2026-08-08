/**
 * Podio del acumulado de temporada.
 *
 * Se crea aparte en vez de generalizar `RankingPodium` porque aquel recibe
 * `RaceResult` —una marca de un evento— y aquí la métrica es un total de puntos.
 * Los tres primeros salen del orden que ya trae la RPC, no de la columna `rank`,
 * que en el acumulado no existe.
 */
import type { SeasonStanding } from "@/lib/results";
import { PodiumCard } from "./PodiumCard";

export function SeasonPodium({ top3, season }: { top3: SeasonStanding[]; season: string }) {
  if (top3.length < 3) return null;

  const card = (s: SeasonStanding, pos: number) => ({
    rank: pos,
    name: s.name,
    metric: `${s.totalPoints} pts`,
    // El acumulado cruza sedes y el corredor puede traer nacionalidad distinta
    // por parada, así que aquí no se muestra bandera.
    nationality: null,
  });

  return (
    <div
      className="hidden md:block"
      style={{ borderBottom: "1px solid color-mix(in srgb, var(--color-white) 6%, transparent)" }}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="mb-10 text-center text-xs font-bold tracking-widest text-white/70 uppercase">
          Temporada {season} · Acumulado
        </p>
        <div className="flex items-end justify-center">
          <PodiumCard r={card(top3[1], 2)} stepH={112} />
          <PodiumCard r={card(top3[0], 1)} stepH={156} isWinner />
          <PodiumCard r={card(top3[2], 3)} stepH={80} />
        </div>
      </div>
    </div>
  );
}
