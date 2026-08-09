import { displayName, formatMetric, type RaceResult } from "@/lib/results";
import { PodiumCard, PodiumMobileList, type PodiumEntry } from "./PodiumCard";

export function RankingPodium({
  top3,
  race,
  division,
}: {
  top3: RaceResult[];
  race: string;
  division: string;
}) {
  if (top3.length < 3) return null;

  const card = (r: RaceResult): PodiumEntry => ({
    rank: r.rank,
    name: displayName(r),
    metric: formatMetric(r, division),
    nationality: r.nationality,
  });

  // El DOM va 1-2-3 —es el orden de la clasificación, y es el que se lee y se
  // tabula—; el 2-1-3 de los escalones se arma con `order` sólo en escritorio.
  const entries = [card(top3[0]), card(top3[1]), card(top3[2])];

  return (
    <section
      aria-label={`Podio de ${race} · ${division}`}
      style={{ borderBottom: "1px solid color-mix(in srgb, var(--color-white) 6%, transparent)" }}
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8">
        <h2 className="mb-6 text-center text-xs font-bold tracking-widest text-white/70 uppercase md:mb-10">
          {race} · {division}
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
