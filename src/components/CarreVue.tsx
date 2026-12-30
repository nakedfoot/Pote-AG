"use client";

import { useState } from "react";
import CarreGraphic from "@/components/CarreGraphic";
import { DEFAUT_CARRE_CM, EPAISSEUR_CM, type PlantDessin } from "@/lib/carres";

const VERT = "#5fae43";

/**
 * Carré vu du dessus, version légère : rectangles unis et pastilles pour les plants, sans aucun filtre SVG.
 * Pensé pour les listes de carrés (synthèse, zones, carrés) où le rendu 3D détaillé ralentit le défilement.
 */
function CarreDessusLeger({ longueur, largeur, plants }: { longueur: number | null; largeur: number | null; plants: PlantDessin[] }) {
  const L = longueur || DEFAUT_CARRE_CM, W = largeur || DEFAUT_CARRE_CM;
  const t = EPAISSEUR_CM * 1.6; // un peu épaissi pour rester lisible
  const sw = L - 2 * t, sh = W - 2 * t;
  return (
    <svg viewBox={`-2 -2 ${L + 4} ${W + 4}`} className="mx-auto block w-full" style={{ maxHeight: "16rem" }} role="img" aria-label={`Carré de ${L} sur ${W} cm vu du dessus`}>
      <rect x={0} y={0} width={L} height={W} fill="#c58d52" stroke="#4a2c12" strokeOpacity={0.7} strokeWidth={0.8} />
      <rect x={t} y={t} width={sw} height={sh} fill="#4a2f19" />
      {[...plants].sort((a, b) => a.y - b.y).map((p) => {
        const grand = p.type === "arbre" || p.type === "arbuste";
        const r = grand ? 18 : Math.min(14, Math.max(5, (p.espacement ?? 20) / 2));
        const cx = t + p.x * sw, cy = t + p.y * sh;
        return (
          <g key={`${p.id}-${p.k ?? 0}`}>
            <circle cx={cx} cy={cy} r={r} fill={VERT} stroke="#2a6a22" strokeWidth={0.8} />
            {(p.fruit || p.fleurs) && <circle cx={cx} cy={cy} r={r * 0.38} fill={(p.fruit ?? p.fleurs) as string} />}
          </g>
        );
      })}
    </svg>
  );
}

/** Carré en vue du dessus (rapide) avec un bouton pour basculer sur la vue 3D détaillée. */
export default function CarreVue({
  longueur, largeur, hauteur, pieds = false, plants = [],
}: { longueur: number | null; largeur: number | null; hauteur: number | null; pieds?: boolean; plants?: PlantDessin[] }) {
  const [trois, setTrois] = useState(false);
  return (
    <div className="relative">
      {trois
        ? <CarreGraphic longueur={longueur} largeur={largeur} hauteur={hauteur} pieds={pieds} plants={plants} />
        : <CarreDessusLeger longueur={longueur} largeur={largeur} plants={plants} />}
      <button
        type="button"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setTrois((v) => !v); }}
        className="absolute right-0 top-0 rounded-full border border-border bg-white/80 px-2 py-0.5 text-[11px] text-muted hover:bg-white dark:bg-black/40"
        title={trois ? "Revenir à la vue de dessus" : "Afficher en 3D (plus lent)"}
      >
        {trois ? "↓ Dessus" : "3D"}
      </button>
    </div>
  );
}
