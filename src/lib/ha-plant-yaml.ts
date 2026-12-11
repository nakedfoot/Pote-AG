import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { get } from "./db";
import { METRIC_KEYS, type MetricKey } from "./metrics";
import { metricEntityId, nodeId } from "./mqtt-publish";
import { listPlants, type PlantRow } from "./queries";
import { getMqttSettings, type MqttSettings } from "./settings";

/**
 * Config YAML de l'intégration « plant » de Home Assistant (https://www.home-assistant.io/integrations/plant/).
 * L'intégration n'a pas de config flow ni de rechargement : le fichier est régénéré, HA doit être redémarré.
 * Valeurs de repli quand un seuil n'est pas défini dans l'appli : les défauts de HA (ex. humidité 20–60) seraient trompeurs.
 */
const PLANT_SENSORS: Partial<Record<MetricKey, { key: string; lo: number; hi: number; minKey: keyof PlantRow; maxKey: keyof PlantRow }>> = {
  hum_sol: { key: "moisture", lo: 0, hi: 100, minKey: "hum_sol_min", maxKey: "hum_sol_max" },
  temp_air: { key: "temperature", lo: -50, hi: 100, minKey: "temp_min", maxKey: "temp_max" },
  ec: { key: "conductivity", lo: 0, hi: 100000, minKey: "ec_min", maxKey: "ec_max" },
  lux: { key: "brightness", lo: 0, hi: 1000000, minKey: "lux_min", maxKey: "lux_max" },
  // hum_air : pas d'équivalent dans l'intégration plant
};

const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);

export function buildPlantYaml(cfg: MqttSettings): { yaml: string; count: number } {
  const blocks: string[] = [];
  for (const p of listPlants()) {
    const metriques = METRIC_KEYS.filter(
      (m) => PLANT_SENSORS[m] && get("SELECT 1 FROM plant_capteur WHERE plant_id = ? AND metrique = ?", p.id, m),
    );
    if (metriques.length === 0) continue;
    const titre = (p.variete ? `${p.nom} (${p.variete})` : p.nom).replace(/[\r\n]+/g, " ");
    const lines = [`  # ${titre}`, `  ${nodeId(cfg, p.id)}:`, "    sensors:"];
    const seuils: string[] = [];
    for (const m of metriques) {
      const d = PLANT_SENSORS[m]!;
      lines.push(`      ${d.key}: ${metricEntityId(cfg, p.id, m)}`);
      seuils.push(`    min_${d.key}: ${num(p[d.minKey], d.lo)}`, `    max_${d.key}: ${num(p[d.maxKey], d.hi)}`);
    }
    blocks.push([...lines, ...seuils].join("\n"));
  }
  const header = "# Généré automatiquement par Potager — ne pas modifier à la main (écrasé à chaque changement de plant).\n";
  return { yaml: header + (blocks.length ? `plant:\n${blocks.join("\n")}\n` : "plant: {}\n"), count: blocks.length };
}

export type PlantYamlResult = { status: "off" | "unchanged" | "written" | "error"; count: number; message?: string };

/** Régénère le fichier s'il est configuré ; ne réécrit que si le contenu change. Ne lève jamais d'exception. */
export function writePlantYaml(cfg: MqttSettings = getMqttSettings()): PlantYamlResult {
  const file = cfg.haPlantFile.trim();
  if (!file) return { status: "off", count: 0 };
  try {
    const { yaml, count } = buildPlantYaml(cfg);
    let current: string | null = null;
    try {
      current = readFileSync(file, "utf8");
    } catch {
      /* fichier absent */
    }
    if (current === yaml) return { status: "unchanged", count };
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, yaml, "utf8");
    return { status: "written", count };
  } catch (e) {
    const message = (e as Error).message;
    console.error("[ha-plant-yaml] écriture impossible :", message);
    return { status: "error", count: 0, message };
  }
}
