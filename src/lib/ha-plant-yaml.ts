import { all } from "./db";
import { deviceName } from "./mqtt-publish";
import { listPlants } from "./queries";

/**
 * Code Lovelace (carte « custom:plant-card ») : une entrée par plant ayant au moins un capteur lié.
 * Les entités sont celles de Zigbee2MQTT : sensor.<nom de la sonde>_<champ> (soil_moisture, temperature, illuminance, battery).
 */
const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const q = (s: string) => JSON.stringify(s); // chaîne YAML valide (échappements inclus)

export function buildPlantYaml(): { yaml: string; count: number } {
  const entries: string[] = [];
  for (const p of listPlants()) {
    const liens = all<{ metrique: string; champ: string; friendly_name: string }>(
      `SELECT pc.metrique, pc.champ, c.friendly_name FROM plant_capteur pc JOIN capteur c ON c.id = pc.capteur_id
       WHERE pc.plant_id = ? ORDER BY pc.metrique`,
      p.id,
    );
    const entite = (m: string) => {
      const l = liens.find((x) => x.metrique === m);
      return l ? `sensor.${slug(l.friendly_name)}_${l.champ}` : null;
    };
    const moisture = entite("hum_sol");
    const temperature = entite("temp_air");
    const light = entite("lux");
    if (!moisture && !temperature && !light) continue;
    const batterieSource = liens.find((x) => x.metrique === "hum_sol") ?? liens[0];
    const type = p.opb_pid ?? p.nom_scientifique?.toLowerCase();
    const lines = [`  - name: ${q(deviceName(p))}`];
    if (type) lines.push(`    plant_type: ${q(type)}`);
    lines.push("    location: outdoor");
    if (moisture) lines.push(`    moisture: ${moisture}`);
    if (temperature) lines.push(`    temperature: ${temperature}`);
    if (batterieSource) lines.push(`    battery: sensor.${slug(batterieSource.friendly_name)}_battery`);
    if (light) lines.push(`    light: ${light}`);
    entries.push(lines.join("\n"));
  }
  const yaml = entries.length ? `type: custom:plant-card\nplants:\n${entries.join("\n")}\n` : "type: custom:plant-card\nplants: []\n";
  return { yaml, count: entries.length };
}
