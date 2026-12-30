"use client";

import { useState } from "react";
import CarreGraphic from "@/components/CarreGraphic";
import { DEFAUT_CARRE_CM, EPAISSEUR_CM, type PlantDessin } from "@/lib/carres";

const V1 = "#4f9f3a", V2 = "#2f7a2a", V3 = "#7cc357";

/** Générateur pseudo-aléatoire déterministe : un même plant garde toujours le même dessin. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const n2 = (v: number) => Number(v.toFixed(1));

/** Rosette de feuilles pointues vues du dessus (un seul tracé). */
function rosette(r: number, n: number, larg: number, rot = 0): string {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 2 * Math.PI) / n, c = Math.cos(a), s = Math.sin(a);
    const pt = (u: number, v: number) => `${n2(c * u - s * v)},${n2(s * u + c * v)}`;
    d += `M0,0 Q${pt(r * 0.5, -r * larg)} ${pt(r, 0)} Q${pt(r * 0.5, r * larg)} 0,0Z`;
  }
  return d;
}

/** Plant vu du dessus, simplifié mais reconnaissable (même familles de formes que la vue 3D) ; centré en (0,0), rayon r. */
function Plante2D({ p, r }: { p: PlantDessin; r: number }) {
  const rnd = rng(p.id * 31 + (p.k ?? 0) * 1009);
  const pastille = (x: number, y: number, rr: number, fill: string) => <circle key={`${x}${y}`} cx={n2(x)} cy={n2(y)} r={n2(rr)} fill={fill} />;
  const fruits = (nb: number, col: string, rr: number) => Array.from({ length: nb }, () => { const a = rnd() * 6.283, d = r * (0.3 + rnd() * 0.55); return pastille(Math.cos(a) * d, Math.sin(a) * d, rr, col); });
  const t = p.type;

  if (t === "arbre" || t === "arbuste" || t === "laurier") {
    const k = t === "arbre" ? 1.5 : 1.15;
    const R = r * k;
    return (
      <>
        <circle r={R} fill={V2} />
        {[[-0.35, -0.25], [0.35, -0.2], [0, 0.4], [-0.3, 0.3], [0.3, 0.3]].map(([x, y], i) => pastille(x * R, y * R, R * 0.52, i % 2 ? V1 : V3))}
        {p.fruit && fruits(6, p.fruit, R * 0.1)}
        {p.fleurs && fruits(9, p.fleurs, R * 0.09)}
      </>
    );
  }
  if (t === "fleur") {
    const col = p.fleurs ?? ["#ec4899", "#f59e0b", "#a855f7", "#ef4444", "#facc15"][p.id % 5];
    return (
      <>
        <path d={rosette(r * 0.9, 6, 0.3)} fill={V1} />
        {Array.from({ length: 6 }, (_, i) => pastille(Math.cos((i * 6.283) / 6) * r * 0.42, Math.sin((i * 6.283) / 6) * r * 0.42, r * 0.28, col))}
        {pastille(0, 0, r * 0.2, "#f7c948")}
      </>
    );
  }
  if (t === "oignon" || t === "ciboulette") {
    const n = 11;
    return (
      <g stroke={V1} strokeWidth={r * 0.1} strokeLinecap="round">
        {Array.from({ length: n }, (_, i) => { const a = (i * 6.283) / n + rnd() * 0.3; const l = r * (0.6 + rnd() * 0.4); return <line key={i} x1={0} y1={0} x2={n2(Math.cos(a) * l)} y2={n2(Math.sin(a) * l)} />; })}
        {t === "ciboulette" && pastille(0, 0, r * 0.18, "#c77dd8")}
      </g>
    );
  }
  if (t === "romarin" || t === "thym") {
    return (
      <>
        <circle r={r * 0.85} fill={V2} />
        {Array.from({ length: 9 }, () => { const a = rnd() * 6.283, d = r * 0.6 * Math.sqrt(rnd()); return pastille(Math.cos(a) * d, Math.sin(a) * d, r * 0.2, rnd() > 0.5 ? V1 : V3); })}
        {p.fleurs && fruits(4, p.fleurs, r * 0.08)}
      </>
    );
  }
  if (t === "grimpante") {
    return (
      <>
        <path d={`M${-r},${r * 0.6} C${-r * 0.4},${-r} ${r * 0.2},${r} ${r},${-r * 0.6}`} fill="none" stroke="#6b4a2a" strokeWidth={r * 0.12} strokeLinecap="round" />
        {[[-0.7, 0.3], [-0.3, -0.35], [0.1, 0.15], [0.45, -0.1], [0.75, -0.5]].map(([x, y], i) => pastille(x * r, y * r, r * 0.3, i % 2 ? V1 : V3))}
        {p.fruit && fruits(3, p.fruit, r * 0.13)}
      </>
    );
  }
  if (t === "fraisier") {
    return (
      <>
        <path d={rosette(r, 3, 0.55, rnd() * 6)} fill={V1} />
        <path d={rosette(r * 0.7, 3, 0.55, rnd() * 6 + 1)} fill={V3} />
        {fruits(3, p.fruit ?? "#d3142b", r * 0.16)}
      </>
    );
  }
  if (t === "tomate" || t === "courgette" || t === "melon" || t === "pomme_de_terre") {
    const grande = t !== "tomate";
    return (
      <>
        <path d={rosette(r * (grande ? 1.15 : 1), grande ? 7 : 9, grande ? 0.5 : 0.28)} fill={V2} />
        <path d={rosette(r * 0.75, grande ? 6 : 8, grande ? 0.5 : 0.28, 0.4)} fill={V1} />
        {p.fruit && t !== "pomme_de_terre" && fruits(grande ? 2 : 4, p.fruit, r * (grande ? 0.2 : 0.14))}
        {t === "pomme_de_terre" && fruits(3, "#f7e9ff", r * 0.1)}
      </>
    );
  }
  // Herbacée, persil, estragon, carotte… : rosette de feuilles
  const n = t === "carotte" || t === "persil" ? 9 : 7;
  return (
    <>
      <path d={rosette(r, n, t === "carotte" ? 0.22 : 0.4)} fill={V2} />
      <path d={rosette(r * 0.7, n, t === "carotte" ? 0.22 : 0.4, 0.35)} fill={V1} />
      {pastille(0, 0, r * 0.12, V3)}
      {p.fruit && fruits(2, p.fruit, r * 0.12)}
    </>
  );
}

/**
 * Carré vu du dessus, version légère : rectangles unis et petits dessins de plantes en formes pleines, sans aucun
 * filtre ni dégradé SVG. Pensé pour les listes de carrés (synthèse, zones, carrés) où le rendu 3D ralentit le défilement.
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
        const r = Math.min(26, Math.max(7, (p.espacement ?? 24) / 2 + 2));
        return (
          <g key={`${p.id}-${p.k ?? 0}`} transform={`translate(${n2(t + p.x * sw)} ${n2(t + p.y * sh)})`}>
            <Plante2D p={p} r={r} />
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
