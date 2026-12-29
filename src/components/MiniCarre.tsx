import { DEFAUT_CARRE_CM, EPAISSEUR_CM, type PlantDessin } from "@/lib/carres";

/**
 * Mini-plan du carré vu du dessus (fond du carré en haut) : cadre en bois, terre, les autres plants en discrets points,
 * le plant concerné en évidence. Pur SVG, sans interaction : se pose dans un coin sans gêner la lecture.
 */
export default function MiniCarre({
  plantId, nomPlant, nomCarre, longueurCm, largeurCm, plants, className = "h-11 w-auto max-w-[5rem]",
}: {
  className?: string;
  plantId: number;
  nomPlant: string;
  nomCarre: string | null;
  longueurCm: number | null;
  largeurCm: number | null;
  plants: PlantDessin[];
}) {
  const L = longueurCm ?? DEFAUT_CARRE_CM;
  const W = largeurCm ?? DEFAUT_CARRE_CM;
  const e = Math.min(EPAISSEUR_CM, L / 4, W / 4);
  const solL = L - 2 * e, solW = W - 2 * e;
  const grand = Math.max(L, W);
  const rAutre = grand * 0.035;
  const rMoi = grand * 0.06;
  const mien = plants.filter((p) => p.id === plantId);
  const autres = plants.filter((p) => p.id !== plantId);
  const px = (p: PlantDessin) => e + p.x * solL;
  const py = (p: PlantDessin) => e + p.y * solW;

  return (
    <svg
      viewBox={`${-grand * 0.03} ${-grand * 0.03} ${L + grand * 0.06} ${W + grand * 0.06}`}
      role="img"
      aria-label={`Position de ${nomPlant}${nomCarre ? ` dans ${nomCarre}` : ""}`}
      className={`pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)] ${className}`}
    >
      <title>{`${nomPlant}${nomCarre ? ` · ${nomCarre}` : ""}`}</title>
      <rect x={0} y={0} width={L} height={W} rx={grand * 0.04} fill="#c9975f" stroke="#8c5f33" strokeWidth={grand * 0.025} />
      <rect x={e} y={e} width={solL} height={solW} rx={grand * 0.02} fill="#5e4129" />
      {autres.map((p, i) => (
        <circle key={`${p.id}-${p.k ?? 0}-${i}`} cx={px(p)} cy={py(p)} r={rAutre} fill="#bcd3a2" opacity={0.55} />
      ))}
      {mien.map((p, i) => (
        <circle key={`m-${p.k ?? 0}-${i}`} cx={px(p)} cy={py(p)} r={rMoi} fill="#ffe27a" stroke="#fff" strokeWidth={grand * 0.025} />
      ))}
    </svg>
  );
}
