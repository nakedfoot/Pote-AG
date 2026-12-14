import { get } from "./db";
import { deviceName, metricEntityId } from "./mqtt-publish";
import { listPlants } from "./queries";

/**
 * Code Lovelace (carte « custom:plant-card ») : une entrée par plant ayant au moins un capteur lié.
 * Humidité du sol et température de l'air viennent des entités publiées par l'appli ; la batterie, de l'entité
 * Zigbee2MQTT du capteur qui mesure le plant (sensor.<friendly_name>_battery).
 */
const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const q = (s: string) => JSON.stringify(s); // chaîne YAML valide (échappements inclus)

export function buildPlantYaml(): { yaml: string; count: number } {
  const entries: string[] = [];
  for (const p of listPlants()) {
    const has = (m: string) => !!get("SELECT 1 FROM plant_capteur WHERE plant_id = ? AND metrique = ?", p.id, m);
    const hasSol = has("hum_sol");
    const hasTemp = has("temp_air");
    if (!hasSol && !hasTemp) continue;
    const capteur = get<{ friendly_name: string }>(
      `SELECT c.friendly_name FROM plant_capteur pc JOIN capteur c ON c.id = pc.capteur_id
       WHERE pc.plant_id = ? ORDER BY CASE pc.metrique WHEN 'hum_sol' THEN 0 ELSE 1 END LIMIT 1`,
      p.id,
    );
    const lines = [`  - name: ${q(deviceName(p))}`];
    if (p.opb_pid) lines.push(`    plant_type: ${q(p.opb_pid)}`);
    lines.push("    location: outdoor");
    if (hasSol) lines.push(`    moisture: ${metricEntityId(p, "hum_sol")}`);
    if (hasTemp) lines.push(`    temperature: ${metricEntityId(p, "temp_air")}`);
    if (capteur?.friendly_name) lines.push(`    battery: sensor.${slug(capteur.friendly_name)}_battery`);
    entries.push(lines.join("\n"));
  }
  const yaml = entries.length ? `type: custom:plant-card\nplants:\n${entries.join("\n")}\n` : "type: custom:plant-card\nplants: []\n";
  return { yaml, count: entries.length };
}
