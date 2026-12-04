import Link from "next/link";
import { releves } from "@/components/CarresSynthese";
import ZoneScene, { type CarrePlace } from "@/components/ZoneScene";
import type { PlantDessin } from "@/lib/carres";
import { getScene } from "@/lib/plans";
import { listPlants, type Carre, type Zone } from "@/lib/queries";

/** Vue isométrique d'une zone (plan + carrés placés avec humidité du sol et lumière du jour) ; rien si la zone n'a pas de plan. */
export default function ZoneVueIso({ zone, carres, dessins }: { zone: Zone; carres: Carre[]; dessins: Map<number, PlantDessin[]> }) {
  const scene = getScene(zone.scene);
  if (!scene) return null;
  const plants = listPlants().filter((p) => p.carre_id !== null && p.statut !== "termine");
  const mine = carres.filter((c) => c.zone_id === zone.id);
  const places = mine.filter((c) => c.scene_x !== null && c.scene_y !== null);
  const arrondi = (v: number) => String(Math.round(v * 10) / 10);
  const scenePlaces: CarrePlace[] = places.map((c) => {
    const r = releves(plants.filter((p) => p.carre_id === c.id));
    return {
      id: c.id, nom: c.nom, longueur_cm: c.longueur_cm, largeur_cm: c.largeur_cm, hauteur_cm: c.hauteur_cm, pieds: c.pieds === 1,
      plants: dessins.get(c.id) ?? [], x: c.scene_x as number, y: c.scene_y as number, rot: c.scene_rot,
      sol: r.sol.valeur !== null ? `${arrondi(r.sol.valeur)} %` : null, lumiere: r.lumiere.valeur !== null ? `${r.lumiere.valeur} mol/m²` : null,
    };
  });
  const nonPlaces = mine.length - places.length;
  return (
    <div className="space-y-2">
      <ZoneScene scene={scene} carres={scenePlaces} />
      {nonPlaces > 0 && (
        <p className="text-xs text-muted">
          {nonPlaces} carré(s) non placé(s) sur le plan. <Link href={`/zones/${zone.id}/plan`} className="underline">Placer les carrés</Link>
        </p>
      )}
    </div>
  );
}
