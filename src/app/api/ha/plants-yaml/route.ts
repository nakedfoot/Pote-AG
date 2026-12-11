import { currentUser } from "@/lib/auth";
import { buildPlantYaml } from "@/lib/ha-plant-yaml";
import { getMqttSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** Téléchargement du YAML de l'intégration « plant » de Home Assistant, généré à la demande. */
export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (u.role !== "admin") return Response.json({ error: "forbidden" }, { status: 403 });
  const { yaml } = buildPlantYaml(getMqttSettings());
  return new Response(yaml, {
    headers: {
      "Content-Type": "text/yaml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="potager_plants.yaml"',
      "Cache-Control": "no-store",
    },
  });
}
