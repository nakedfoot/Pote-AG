import { all, get } from "./db";
import { getLive } from "./live";
import { debutJourLocal, secondesDepuisMinuit } from "./irrigation";
import { getIrrigationSettings } from "./settings";
import { METRICS, etatMesure, type Etat, type MetricKey } from "./metrics";

/**
 * Mémorise le résultat d'une fonction quelques secondes : la page de synthèse relit plusieurs fois les mêmes mesures
 * (statuts, carrés, zones d'irrigation) pendant un même rendu. Fonctionne partout (pages, routes, service MQTT).
 */
function memo<A extends (string | number)[], R>(fn: (...a: A) => R, ttlMs = 3000): (...a: A) => R {
  const m = new Map<string, { exp: number; v: R }>();
  return (...a: A) => {
    const now = Date.now();
    const k = a.join("|");
    const hit = m.get(k);
    if (hit && hit.exp > now) return hit.v;
    if (m.size > 500) for (const [key, e] of m) if (e.exp <= now) m.delete(key);
    const v = fn(...a);
    m.set(k, { exp: now + ttlMs, v });
    return v;
  };
}

export type Zone = { id: number; nom: string; couleur: string; scene: string | null };
export type Carre = {
  id: number; zone_id: number; nom: string; dimensions: string | null; exposition: string | null;
  /** Dimensions en cm : longueur, largeur, hauteur du cadre */
  longueur_cm: number | null; largeur_cm: number | null; hauteur_cm: number | null;
  /** 1 si le carré repose sur quatre pieds */
  pieds: number;
  /** Position dans le plan de la zone (m, coin avant-gauche) ; null = non placé */
  scene_x: number | null; scene_y: number | null; scene_rot: number;
};
export type Plant = {
  id: number; carre_id: number | null; nom: string; variete: string | null; photo: string | null;
  opb_pid: string | null; opb_data: string | null;
  date_semis: string | null; date_plantation: string | null; date_plantation_prevue: string | null; date_recolte_prevue: string | null;
  duree_germination_semaines: number | null; duree_pousse_semaines: number | null;
  statut: string; notes: string | null;
  temp_min: number | null; temp_max: number | null;
  hum_air_min: number | null; hum_air_max: number | null;
  hum_sol_min: number | null; hum_sol_max: number | null;
  ec_min: number | null; ec_max: number | null;
  lux_min: number | null; lux_max: number | null;
  /** Objectif de lumière reçue sur une journée (mol/m²/jour) */
  dli_min: number | null; dli_max: number | null;
  nom_scientifique: string | null;
  mois_semis: string | null; mois_plantation: string | null; mois_floraison: string | null; mois_fructification: string | null;
  mois_recolte: string | null; mois_taille: string | null; mois_dormance: string | null;
  cycle: string | null; exposition: string | null; arrosage: string | null; rusticite: string | null;
  ph_min: number | null; ph_max: number | null; hauteur_cm: number | null; espacement_cm: number | null;
  jours_recolte: number | null; comestible: string | null; toxicite: string | null; description: string | null;
  /** JSON SourcesData : provenance de chaque champ et identifiants dans chaque source */
  sources_data: string | null;
  /** Position dans le carré (fractions 0..1 de la terre) ; null = disposition automatique */
  plan_x: number | null; plan_y: number | null;
  /** Taille de la zone de plantation dans le carré (fractions 0..1 de la terre) ; null = taille par défaut */
  plan_w: number | null; plan_h: number | null;
  /** Nombre d'unités plantées (≥ 1) */
  quantite: number;
  /** Forme dessinée dans le carré (clé de TYPES_PLANTE) ; null = déduite du nom */
  type_plante: string | null;
};
export type PlantRow = Plant & { carre_nom: string | null; zone_id: number | null; zone_nom: string | null };
export type Evenement = { id: number; plant_id: number; type: string; date: string; commentaire: string | null };

export const listZones = () => all<Zone>("SELECT * FROM zone ORDER BY nom");
export const listCarres = () =>
  all<Carre & { zone_nom: string; nb_plants: number }>(
    `SELECT c.*, z.nom zone_nom, (SELECT COUNT(*) FROM plant p WHERE p.carre_id = c.id) nb_plants
     FROM carre c JOIN zone z ON z.id = c.zone_id ORDER BY z.nom, c.nom`,
  );
export const getPlant = (id: number) => get<PlantRow>(PLANT_SQL + " WHERE p.id = ?", id);
export const listPlants = () => all<PlantRow>(PLANT_SQL + " ORDER BY z.nom, c.nom, p.nom");
export type Hauteur = { id: number; plant_id: number; date: string; hauteur_cm: number; commentaire: string | null };
/** Historique des hauteurs mesurées, de la plus récente à la plus ancienne. */
export const listHauteurs = (plantId: number) =>
  all<Hauteur>("SELECT * FROM plant_hauteur WHERE plant_id = ? ORDER BY date DESC, id DESC", plantId);
export const derniereHauteur = (plantId: number) =>
  get<Hauteur>("SELECT * FROM plant_hauteur WHERE plant_id = ? ORDER BY date DESC, id DESC LIMIT 1", plantId);
export const listEvenements = (plantId: number) =>
  all<Evenement>("SELECT * FROM evenement WHERE plant_id = ? ORDER BY date DESC, id DESC", plantId);

const PLANT_SQL = `SELECT p.*, c.nom carre_nom, z.id zone_id, z.nom zone_nom
  FROM plant p LEFT JOIN carre c ON c.id = p.carre_id LEFT JOIN zone z ON z.id = c.zone_id`;

export function ageJours(date: string | null): number | null {
  if (!date) return null;
  const d = new Date(date).getTime();
  return Number.isNaN(d) ? null : Math.floor((Date.now() - d) / 86400000);
}

export function formatDate(date: string | null): string {
  if (!date) return "—";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("fr-FR");
}

export type PlantMesure = {
  metrique: MetricKey; capteur: string; champ: string;
  valeur: number | null; ts: number | null; etat: Etat;
};

/** Dernières mesures brutes des capteurs d'un plant (mémorisées 3 s : la synthèse les relit plusieurs fois). */
const mesuresDuPlant = memo((plantId: number) => {
  const rows = all<{ capteur_id: number; metrique: MetricKey; champ: string; nom: string }>(
    `SELECT pc.capteur_id, pc.metrique, pc.champ, c.friendly_name nom
     FROM plant_capteur pc JOIN capteur c ON c.id = pc.capteur_id WHERE pc.plant_id = ?`,
    plantId,
  );
  return rows.map((r) => ({
    ...r,
    mesure: get<{ valeur: number; ts: number }>(
      "SELECT valeur, ts FROM mesure WHERE capteur_id = ? AND champ = ? ORDER BY ts DESC LIMIT 1",
      r.capteur_id, r.champ,
    ),
  }));
});

/** Dernière mesure et état (vs seuils) pour chaque capteur associé au plant. */
export function plantMesures(p: Plant): PlantMesure[] {
  return mesuresDuPlant(p.id).map((r) => {
    const min = p[METRICS[r.metrique].min as keyof Plant] as number | null;
    const max = p[METRICS[r.metrique].max as keyof Plant] as number | null;
    return {
      metrique: r.metrique, capteur: r.nom, champ: r.champ,
      valeur: r.mesure?.valeur ?? null, ts: r.mesure?.ts ?? null, etat: etatMesure(r.mesure?.valeur ?? null, min, max),
    };
  });
}

export type SondeCarre = { id: number; nom: string; modele: string | null };
/** Sondes (appareils non commutables) rendues disponibles (page Sondes) pour être posées sur un carré. */
export const listSondesDisponibles = () =>
  all<SondeCarre>("SELECT id, friendly_name nom, modele FROM capteur WHERE commutable = 0 AND actif = 1 ORDER BY friendly_name");
/** Sondes posées sur chaque carré : carre_id -> ids de sondes. */
export function sondesParCarre(): Map<number, number[]> {
  const out = new Map<number, number[]>();
  for (const r of all<{ carre_id: number; capteur_id: number }>("SELECT carre_id, capteur_id FROM carre_capteur")) {
    out.set(r.carre_id, [...(out.get(r.carre_id) ?? []), r.capteur_id]);
  }
  return out;
}

export const STALE_MS = 3 * 3_600_000; // mesure considérée périmée au-delà de 3 h
export const BATTERIE_BASSE = 20;
/** Une mesure est périmée si elle n'existe pas ou date de plus de STALE_MS. */
export const estPerime = (ts: number | null) => ts === null || Date.now() - ts > STALE_MS;

/** Lux -> µmol/m²/s de lumière utile (PPFD) : facteur usuel de la lumière du jour (~54 lx par µmol/m²/s). */
const LUX_VERS_PPFD = 0.0185;
/** Au-delà de cet écart entre deux mesures, le capteur est considéré muet : on n'extrapole pas la lumière. */
const TROU_MAX_MS = 15 * 60_000;
/** Un objectif minimal de lumière n'est jugé « manqué » qu'en fin de journée (avant, la journée n'est pas finie). */
const HEURE_BILAN_DLI = 21;

export type DliJour = {
  /** Lumière reçue depuis minuit (mol/m²), null sans capteur de luminosité ou sans mesure du jour */
  valeur: number | null;
  etat: Etat;
  /** Capteur de luminosité utilisé */
  capteur: string | null;
};

/** Lumière reçue depuis minuit mesurée par un champ de capteur (mol/m²) : partagée entre les plants d'un même carré, mémorisée 3 s. */
const dliCapteur = memo((capteurId: number, champ: string, now: number): number | null => {
  const debut = debutJourLocal(now, getIrrigationSettings().fuseau);
  const pts = all<{ ts: number; valeur: number }>(
    "SELECT ts, valeur FROM mesure WHERE capteur_id = ? AND champ = ? AND ts >= ? ORDER BY ts", capteurId, champ, debut,
  );
  if (pts.length === 0) return null;
  let umol = 0; // µmol/m²
  for (let i = 0; i < pts.length; i++) {
    const fin = i + 1 < pts.length ? pts[i + 1].ts : now;
    const dt = Math.max(0, Math.min(fin - pts[i].ts, TROU_MAX_MS)) / 1000;
    umol += Math.max(0, pts[i].valeur) * LUX_VERS_PPFD * dt;
  }
  return Math.round(umol / 1e4) / 100; // mol/m², 2 décimales
});

/** Intégrale de la luminosité depuis minuit (heure locale) : lumière reçue aujourd'hui en mol/m². */
export function dliAujourdhui(p: Plant, now = Date.now()): DliJour {
  // Même instant pour tous les appels d'une requête (à la minute près) : le cache peut servir
  const cap = get<{ capteur_id: number; champ: string; nom: string }>(
    `SELECT pc.capteur_id, pc.champ, c.friendly_name nom FROM plant_capteur pc JOIN capteur c ON c.id = pc.capteur_id
     WHERE pc.plant_id = ? AND pc.metrique = 'lux' LIMIT 1`, p.id,
  );
  if (!cap) return { valeur: null, etat: "inconnu", capteur: null };
  const valeur = dliCapteur(cap.capteur_id, cap.champ, Math.floor(now / 60_000) * 60_000);
  if (valeur === null) return { valeur: null, etat: "inconnu", capteur: cap.nom };
  let etat: Etat = "inconnu";
  if (p.dli_min !== null || p.dli_max !== null) {
    const finDeJournee = secondesDepuisMinuit(now, getIrrigationSettings().fuseau) >= HEURE_BILAN_DLI * 3600;
    // Pas d'alerte haute : trop de lumière n'est pas un problème
    etat = p.dli_min !== null && valeur < p.dli_min && finDeJournee ? "bas" : "ok";
  }
  return { valeur, etat, capteur: cap.nom };
}

export type PlantStatus = {
  mesures: PlantMesure[];
  /** Lumière reçue aujourd'hui (intégrale de la luminosité depuis minuit) */
  dli: DliJour;
  /** État global (pastille « à surveiller ») : uniquement l'humidité du sol */
  pire: Etat;
  /** Humidité du sol hors plage (trop basse ou trop haute) : seul critère de « à surveiller » avec le capteur muet */
  solHorsPlage: boolean;
  perime: boolean;
  batterie: number | null;
  batterieBasse: boolean;
  aArroser: boolean;
  dernierArrosage: string | null;
};

export function plantStatus(p: Plant): PlantStatus {
  const mesures = plantMesures(p);
  const dli = dliAujourdhui(p);
  const etats = mesures.filter((m) => m.metrique === "hum_sol").map((m) => m.etat);
  const pire: Etat = etats.includes("haut") ? "haut" : etats.includes("bas") ? "bas" : etats.includes("ok") ? "ok" : "inconnu";
  const perime = mesures.some((m) => m.ts === null || Date.now() - m.ts > STALE_MS);
  // Batterie : dernière valeur reçue (mémoire) des sondes actives du carré dont la batterie est retenue (page Sondes).
  const noms = all<{ friendly_name: string }>(
    `SELECT DISTINCT c.friendly_name FROM plant p
     JOIN carre_capteur cc ON cc.carre_id = p.carre_id
     JOIN capteur c ON c.id = cc.capteur_id AND c.actif = 1
     JOIN capteur_champ_actif a ON a.capteur_id = c.id AND a.champ = 'battery'
     WHERE p.id = ?`, p.id,
  );
  const bats = noms.map((n) => getLive(n.friendly_name)?.values.battery).filter((b): b is number => typeof b === "number");
  const batterie = bats.length ? Math.min(...bats) : null;
  const sol = mesures.find((m) => m.metrique === "hum_sol");
  return {
    mesures, dli, pire, perime, batterie,
    solHorsPlage: sol?.etat === "bas" || sol?.etat === "haut",
    batterieBasse: batterie !== null && batterie <= BATTERIE_BASSE,
    aArroser: sol?.etat === "bas",
    dernierArrosage: get<{ d: string | null }>("SELECT MAX(date) d FROM evenement WHERE plant_id = ? AND type = 'arrosage'", p.id)?.d ?? null,
  };
}

export function ilYa(ts: number | null): string {
  if (ts === null) return "jamais";
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  if (min < 1440) return `il y a ${Math.floor(min / 60)} h`;
  return `il y a ${Math.floor(min / 1440)} j`;
}
