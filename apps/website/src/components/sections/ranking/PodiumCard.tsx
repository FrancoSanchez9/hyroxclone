import { m } from "framer-motion";
import { cn } from "@/lib/utils";
import { Flag } from "./Flag";
import { ACCENT } from "@/lib/theme";

/**
 * Un escalón del podio. Recibe la marca ya formateada porque cada modalidad la
 * expresa distinto — tiempo, vueltas o kilómetros — y el podio no tiene por qué
 * saber cuál aplica.
 */
export interface PodiumEntry {
  rank: number | null;
  name: string;
  metric: string;
  nationality: string | null;
}

export function PodiumCard({
  r,
  stepH,
  isWinner,
  className,
}: {
  r: PodiumEntry;
  stepH: number;
  isWinner?: boolean;
  /** El DOM va 1-2-3; el orden visual 2-1-3 se arma con utilidades `order-*`. */
  className?: string;
}) {
  return (
    <m.div
      initial={{ opacity: 0, y: isWinner ? 24 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: isWinner ? 0 : 0.12,
        ease: [0.23, 1, 0.32, 1],
      }}
      className={cn("flex flex-col items-center", isWinner ? "w-52 z-10" : "w-44", className)}
    >
      {/* Info card */}
      <div
        className={cn(
          "w-full flex flex-col items-center px-4 pt-5 pb-4 gap-1 border",
          isWinner ? "border-rl-accent-ink/50 bg-rl-accent-ink/10" : "border-white/10 bg-white/2",
        )}
      >
        {r.nationality && (
          <div className="flex items-center gap-2 mb-1">
            <Flag code={r.nationality.slice(0, 2).toLowerCase()} />
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">
              {r.nationality}
            </span>
          </div>
        )}
        {isWinner ? (
          <p
            className="text-white text-center uppercase leading-none text-pretty"
            style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "1.6rem",
              letterSpacing: "0.06em",
            }}
          >
            {r.name}
          </p>
        ) : (
          <p className="text-sm font-bold text-white/90 text-center leading-tight text-pretty">
            {r.name}
          </p>
        )}
        <p
          className={cn(
            "tabular-nums font-bold text-center mt-0.5",
            isWinner ? "text-white" : "text-white/70",
          )}
          style={
            isWinner
              ? {
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: "2rem",
                  letterSpacing: "0.05em",
                }
              : { fontSize: "1.1rem" }
          }
        >
          {r.metric}
        </p>
      </div>
      {/* Step */}
      <div
        className={cn("w-full flex items-center justify-center", !isWinner && "bg-white/12")}
        style={{ height: stepH, background: isWinner ? ACCENT : undefined }}
      >
        <span
          className={cn(isWinner ? "text-black" : "text-white/70")}
          style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: isWinner ? "5rem" : "3.5rem",
            letterSpacing: "0.04em",
            lineHeight: 1,
          }}
        >
          {r.rank}
        </span>
      </div>
    </m.div>
  );
}

/**
 * El podio en móvil. La versión de escalones necesita 600 px de ancho para no
 * amontonarse, así que en teléfono el mismo dato se cuenta en tres filas: el
 * momento emocional de la página no puede desaparecer justo donde más se
 * consulta un ranking.
 */
export function PodiumMobileList({ entries }: { entries: PodiumEntry[] }) {
  return (
    <ol className="flex flex-col gap-2 md:hidden">
      {entries.map((r) => {
        const isWinner = r.rank === 1;
        return (
          <li
            key={`${r.rank}-${r.name}`}
            className={cn(
              "flex items-center gap-3 border p-3",
              isWinner
                ? "border-rl-accent-ink/50 bg-rl-accent-ink/10"
                : "border-white/10 bg-white/[0.02]",
            )}
          >
            <span
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center tabular-nums leading-none",
                isWinner ? "text-black" : "bg-white/10 text-white/80",
              )}
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: "1.75rem",
                background: isWinner ? ACCENT : undefined,
              }}
            >
              {r.rank}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-pretty font-bold leading-tight text-white">{r.name}</p>
              {r.nationality && (
                <span className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-white/60">
                  <Flag code={r.nationality.slice(0, 2).toLowerCase()} />
                  {r.nationality}
                </span>
              )}
            </div>
            <p
              className={cn(
                "shrink-0 tabular-nums font-bold",
                isWinner ? "text-white" : "text-white/80",
              )}
            >
              {r.metric}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
