import { displayName, formatMetric, type RaceResult } from "@/lib/results";
import { PodiumCard } from "./PodiumCard";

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

  const card = (r: RaceResult) => ({
    rank: r.rank,
    name: displayName(r),
    metric: formatMetric(r, division),
    nationality: r.nationality,
  });

  return (
    <div
      className="hidden md:block"
      style={{ borderBottom: "1px solid color-mix(in srgb, var(--color-white) 6%, transparent)" }}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="mb-10 text-center text-xs font-bold tracking-widest text-white/70 uppercase">
          {race} · {division}
        </p>
        <div className="flex items-end justify-center">
          <PodiumCard r={card(top3[1])} stepH={112} />
          <PodiumCard r={card(top3[0])} stepH={156} isWinner />
          <PodiumCard r={card(top3[2])} stepH={80} />
        </div>
      </div>
    </div>
  );
}
