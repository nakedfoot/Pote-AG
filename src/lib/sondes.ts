import { all } from "./db";
import { getLive } from "./live";
import { METRICS, Z2M_FIELD_HINTS, type MetricKey } from "./metrics";
import { STALE_MS } from "./queries";

export type ChampSonde = { champ: string; label: string; icone: string; unite: string; valeur: number };

export type Sonde = {
  id: number;
  nom: string;
  modele: string | null;
  /** Dernier message Zigbee2MQTT reçu (mémoire), sinon dernier contact enregistré. */
  ts: number | null;
  perime: boolean;
  batterie: number | null;
  signal: number | null;
  tension: number | null;
  /** Mesures (hors batterie / signal / tension), telles que remontées par Zigbee2MQTT. */
  champs: ChampSonde[];
  carres: string[];
  plants: string[];
};

const TECHNIQUES = new Set(["battery", "linkquality", "voltage"]);

/** Réglages de la sonde (étalonnage, seuils d'alerte, fréquence d'échantillonnage) : pas des mesures. */
const REGLAGES = /calibration|warning|sampling/i;

const CONNUS: Record<string, { label: string; icone: string; unite: string }> = {
  soil_moisture: { label: "Humidité du sol", icone: "💧", unite: "%" },
  temperature: { label: "Température", icone: "🌡️", unite: "°C" },
  humidity: { label: "Humidité de l'air", icone: "💨", unite: "%" },
  illuminance: { label: "Luminosité", icone: "☀️", unite: "lx" },
  illuminance_lux: { label: "Luminosité", icone: "☀️", unite: "lx" },
  soil_fertility: { label: "Fertilité", icone: "🧪", unite: "µS/cm" },
  pressure: { label: "Pression", icone: "🧭", unite: "hPa" },
};

function infoChamp(champ: string, unites: Map<string, string | null>) {
  const connu = CONNUS[champ];
  if (connu) return { ...connu, unite: unites.get(champ) ?? connu.unite };
  const metrique = (Object.keys(Z2M_FIELD_HINTS) as MetricKey[]).find((m) => Z2M_FIELD_HINTS[m].includes(champ));
  if (metrique) return { label: METRICS[metrique].label, icone: METRICS[metrique].icone, unite: unites.get(champ) ?? METRICS[metrique].unite };
  return { label: champ.replace(/_/g, " "), icone: "📈", unite: unites.get(champ) ?? "" };
}

export type TypeDonnee = { champ: string; label: string; icone: string; unite: string; valeur: number | null; retenu: boolean };
export type SondeAdmin = { id: number; nom: string; modele: string | null; actif: boolean; ts: number | null; types: TypeDonnee[] };

/** Toutes les sondes Zigbee2MQTT détectées (hors vannes), avec leurs types de données et ce qui est retenu (page Sondes). */
export function listSondesAdmin(): SondeAdmin[] {
  const rows = all<{ id: number; friendly_name: string; modele: string | null; champs: string; dernier_contact: string | null; actif: number }>(
    "SELECT id, friendly_name, modele, champs, dernier_contact, actif FROM capteur WHERE commutable = 0 ORDER BY actif DESC, friendly_name",
  );
  return rows.map((r) => {
    const live = getLive(r.friendly_name);
    const retenus = new Set(all<{ champ: string }>("SELECT champ FROM capteur_champ_actif WHERE capteur_id = ?", r.id).map((c) => c.champ));
    let declares: { champ: string; unite: string | null }[] = [];
    try { declares = JSON.parse(r.champs || "[]"); } catch { /* champs illisibles */ }
    const unites = new Map(declares.map((c) => [c.champ, c.unite]));
    const noms = new Set([...declares.map((c) => c.champ), ...Object.keys(live?.values ?? {})].filter((c) => !REGLAGES.test(c) && c !== "linkquality" && c !== "voltage"));
    if (typeof live?.values.battery === "number" || retenus.has("battery")) noms.add("battery");
    const types: TypeDonnee[] = [...noms].sort((a, b) => Number(a === "battery") - Number(b === "battery") || a.localeCompare(b)).map((c) => ({
      champ: c,
      ...(c === "battery" ? { label: "Batterie", icone: "🔋", unite: "%" } : infoChamp(c, unites)),
      valeur: typeof live?.values[c] === "number" ? live.values[c] : null,
      retenu: retenus.has(c),
    }));
    const ts = live?.ts ?? (r.dernier_contact ? Date.parse(r.dernier_contact) || null : null);
    return { id: r.id, nom: r.friendly_name, modele: r.modele, actif: r.actif === 1, ts, types };
  });
}

/** Une entrée par sonde (appareil Zigbee2MQTT non commutable, rendu disponible et posé sur au moins un carré). */
export function listSondes(): Sonde[] {
  const rows = all<{ id: number; friendly_name: string; modele: string | null; champs: string; dernier_contact: string | null }>(
    "SELECT id, friendly_name, modele, champs, dernier_contact FROM capteur WHERE commutable = 0 AND actif = 1 ORDER BY friendly_name",
  );
  const out: Sonde[] = [];
  for (const r of rows) {
    const live = getLive(r.friendly_name);
    const retenus = new Set(all<{ champ: string }>("SELECT champ FROM capteur_champ_actif WHERE capteur_id = ?", r.id).map((c) => c.champ));
    const carres = all<{ nom: string }>(
      "SELECT ca.nom FROM carre_capteur cc JOIN carre ca ON ca.id = cc.carre_id WHERE cc.capteur_id = ? ORDER BY ca.nom",
      r.id,
    ).map((c) => c.nom);
    if (carres.length === 0) continue; // seulement les sondes posées sur un carré
    const plants = all<{ nom: string }>(
      `SELECT p.nom FROM plant p JOIN carre_capteur cc ON cc.carre_id = p.carre_id WHERE cc.capteur_id = ? ORDER BY p.nom`,
      r.id,
    ).map((p) => p.nom);

    let declares: { champ: string; unite: string | null }[] = [];
    try { declares = JSON.parse(r.champs || "[]"); } catch { /* champs illisibles : on se rabat sur le direct */ }
    const unites = new Map(declares.map((c) => [c.champ, c.unite]));
    const noms = new Set([...declares.map((c) => c.champ), ...Object.keys(live?.values ?? {})].filter((c) => !TECHNIQUES.has(c) && !REGLAGES.test(c) && retenus.has(c)));
    const champs: ChampSonde[] = [...noms]
      .filter((c) => typeof live?.values[c] === "number")
      .map((c) => ({ champ: c, ...infoChamp(c, unites), valeur: live!.values[c] }));

    const ts = live?.ts ?? (r.dernier_contact ? Date.parse(r.dernier_contact) || null : null);
    out.push({
      id: r.id,
      nom: r.friendly_name,
      modele: r.modele,
      ts,
      perime: ts === null || Date.now() - ts > STALE_MS,
      batterie: retenus.has("battery") ? live?.values.battery ?? null : null,
      signal: live?.values.linkquality ?? null,
      tension: live?.values.voltage ?? null,
      champs,
      carres,
      plants,
    });
  }
  return out;
}
