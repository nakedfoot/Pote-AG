import { DEFAUT_CARRE_CM, EPAISSEUR_CM, type PlantDessin } from "@/lib/carres";

/**
 * Mini-plan du carré vu du dessus (fond du carré en haut) : cadre en bois, terre, et pour chaque fiche de plant
 * un seul point en son centre, entouré d'un trait quand elle couvre une zone (plusieurs unités).
 * Le plant concerné est en évidence, les autres restent discrets. Pur SVG, sans interaction.
 */
export default function MiniCarre({
  plantId, nomPlant, nomCarre, longueurCm, largeurCm, plants, className = "h-11 w-auto max-w-[5rem]",
}: {
  plantId: number;
  nomPlant: string;
  nomCarre: string | null;
  longueurCm: number | null;
  largeurCm: number | null;
  plants: PlantDessin[];
  className?: string;
}) {
  const L = longueurCm ?? DEFAUT_CARRE_CM;
  const W = largeurCm ?? DEFAUT_CARRE_CM;
  const e = Math.min(EPAISSEUR_CM, L / 4, W / 4);
  const solL = L - 2 * e, solW = W - 2 * e;
  const grand = Math.max(L, W);

  // Une seule marque par fiche : son centre (celui de la zone s'il y en a une)
  const fiches = new Map<number, { cx: number; cy: number; zone?: PlantDessin["zone"] }>();
  for (const p of plants) {
    if (fiches.has(p.id)) continue;
    fiches.set(p.id, { cx: p.zone?.x ?? p.x, cy: p.zone?.y ?? p.y, zone: p.zone });
  }
  const X = (f: number) => e + f * solL;
  const Y = (f: number) => e + f * solW;
  const dessiner = (id: number, moi: boolean) => {
    const f = fiches.get(id);
    if (!f) return null;
    const z = f.zone;
    return (
      <g key={id}>
        {z && (
          <rect
            x={X(z.x - z.w / 2)} y={Y(z.y - z.h / 2)} width={z.w * solL} height={z.h * solW} rx={grand * 0.02}
            fill={moi ? "#ffe27a" : "#bcd3a2"} fillOpacity={moi ? 0.2 : 0.1}
            stroke={moi ? "#ffe27a" : "#bcd3a2"} strokeOpacity={moi ? 1 : 0.5} strokeWidth={grand * (moi ? 0.022 : 0.014)}
          />
        )}
        {moi ? (
          <circle cx={X(f.cx)} cy={Y(f.cy)} r={grand * 0.06} fill="#ffe27a" stroke="#fff" strokeWidth={grand * 0.025} />
        ) : (
          <circle cx={X(f.cx)} cy={Y(f.cy)} r={grand * 0.035} fill="#bcd3a2" opacity={0.55} />
        )}
      </g>
    );
  };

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
      {[...fiches.keys()].filter((id) => id !== plantId).map((id) => dessiner(id, false))}
      {dessiner(plantId, true)}
    </svg>
  );
}
