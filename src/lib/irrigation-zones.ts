import { getLive } from "./live";
import { listCanauxVue, type CanalVue } from "./irrigation-service";
import { METRICS, METRIC_KEYS, etatMesure, type Etat, type MetricKey } from "./metrics";
import { listPlants, plantMesures, STALE_MS, BATTERIE_BASSE, type PlantRow } from "./queries";

export type CapteurZone = {
  cle: string;
  metrique: MetricKey;
  capteur: string;
  valeur: number | null;
  ts: number | null;
  perime: boolean;
  etat: Etat;
  batterie: number | null;
  plants: string[];
};

export type SeuilZone = { metrique: MetricKey; min: number | null; max: number | null; note?: string };

export type ZoneIrrigation = {
  canal: CanalVue;
  plants: PlantRow[];
  /** Plant qui déclenche l'irrigation en premier : celui dont le seuil minimal d'humidité du sol est le plus haut. */
  reference: PlantRow | null;
  capteurs: CapteurZone[];
  seuils: SeuilZone[];
  /** Plage d'humidité du sol acceptée par tous les plants du canal : mini le plus haut, maxi le plus bas (repli : seuil/cible du canal). */
  plageSol: { min: number; max: number };
};

export { BATTERIE_BASSE };

/** Vignettes « zone d'irrigation » : un canal, ses plants, tous leurs capteurs et les seuils du plant de référence. */
export function listZonesIrrigation(): ZoneIrrigation[] {
  const plants = listPlants().filter((p) => p.statut !== "termine");
  return listCanauxVue().map((canal) => {
    const ids = new Set(canal.carres.map((c) => c.id));
    const duCanal = plants.filter((p) => p.carre_id !== null && ids.has(p.carre_id));
    const reference =
      duCanal
        .filter((p) => p.hum_sol_min !== null)
        .sort((a, b) => (b.hum_sol_min ?? 0) - (a.hum_sol_min ?? 0) || a.nom.localeCompare(b.nom))[0] ?? null;

    const minsPlants = duCanal.map((p) => p.hum_sol_min).filter((v): v is number => v !== null);
    const maxsPlants = duCanal.map((p) => p.hum_sol_max).filter((v): v is number => v !== null);
    const plageSol = {
      min: minsPlants.length ? Math.max(...minsPlants) : canal.config.seuil,
      max: maxsPlants.length ? Math.min(...maxsPlants) : canal.config.cible,
    };

    const bornes = (m: MetricKey) => {
      if (m === "hum_sol") return plageSol;
      return {
        min: (reference?.[METRICS[m].min as keyof PlantRow] as number | null) ?? null,
        max: (reference?.[METRICS[m].max as keyof PlantRow] as number | null) ?? null,
      };
    };

    const parCle = new Map<string, CapteurZone>();
    for (const p of duCanal) {
      for (const m of plantMesures(p)) {
        const cle = `${m.capteur}|${m.champ}`;
        const existant = parCle.get(cle);
        if (existant) {
          existant.plants.push(p.nom);
          continue;
        }
        const b = bornes(m.metrique);
        const bat = getLive(m.capteur)?.values.battery;
        parCle.set(cle, {
          cle,
          metrique: m.metrique,
          capteur: m.capteur,
          valeur: m.valeur,
          ts: m.ts,
          perime: m.ts === null || Date.now() - m.ts > STALE_MS,
          etat: etatMesure(m.valeur, b.min, b.max),
          batterie: typeof bat === "number" ? bat : null,
          plants: [p.nom],
        });
      }
    }
    const capteurs = [...parCle.values()].sort(
      (a, b) => METRIC_KEYS.indexOf(a.metrique) - METRIC_KEYS.indexOf(b.metrique) || a.capteur.localeCompare(b.capteur),
    );

    const seuils: SeuilZone[] = [];
    for (const m of METRIC_KEYS) {
      const b = bornes(m);
      if (m === "hum_sol") seuils.push({ metrique: m, ...b, note: "déclenchement → cible" });
      else if (m === "temp_air") seuils.push({ metrique: m, min: canal.config.temp_min, max: b.max, note: `pas d'arrosage sous ${canal.config.temp_min} °C` });
      else if ((b.min !== null || b.max !== null) && capteurs.some((c) => c.metrique === m)) seuils.push({ metrique: m, ...b });
    }
    return { canal, plants: duCanal, reference, capteurs, seuils, plageSol };
  });
}
