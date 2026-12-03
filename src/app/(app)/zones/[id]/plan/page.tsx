import { notFound } from "next/navigation";
import ZoneSceneEditor from "@/components/ZoneSceneEditor";
import { getScene } from "@/lib/plans";
import { listCarres, listZones } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PlanZonePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const zone = listZones().find((z) => z.id === Number(id));
  if (!zone || !getScene(zone.scene)) notFound();
  const carres = listCarres()
    .filter((c) => c.zone_id === zone.id)
    .map((c) => ({ id: c.id, nom: c.nom, longueur_cm: c.longueur_cm, largeur_cm: c.largeur_cm, x: c.scene_x, y: c.scene_y, rot: c.scene_rot }));
  return (
    <div className="max-w-6xl">
      <ZoneSceneEditor zoneId={zone.id} zoneNom={zone.nom} sceneId={zone.scene!} carres={carres} />
    </div>
  );
}
