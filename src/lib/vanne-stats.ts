import { getLive } from "./live";
import { getIrrigationSettings } from "./settings";

export type VanneStats = {
  ts: number | null;
  /** Anomalie signalée par la vanne (null si inconnue) */
  anomalie: { label: string; alerte: boolean } | null;
  verrou: boolean | null;
  unite: string;
  /** Arrosage en cours (temps réel) */
  enCours: { dureeS: number | null; volume: number | null } | null;
  derniereHeure: { dureeS: number | null; volume: number | null } | null;
  cycle: {
    statut: string; enCours: boolean; declenchement: string | null; mode: string | null;
    debut: string | null; fin: string | null; dureeS: number | null; volume: number | null;
  } | null;
  reglages: {
    mode: string | null; dureeS: number | null; volume: number | null;
    alarmeFuite: { actif: boolean; minutes: number | null } | null;
    alarmeManque: { actif: boolean; minutes: number | null } | null;
    fermetureAuto: boolean | null;
    reportPluie: string | null;
  };
  appareil: { batterie: number | null; signal: number | null; vu: string | null; firmware: string | null; majDispo: boolean };
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const txt = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);

const ANOMALIES: Record<string, string> = {
  normal: "Fonctionnement normal",
  water_shortage: "Manque d'eau",
  water_leakage: "Fuite d'eau",
  water_leak: "Fuite d'eau",
  shortage_and_leakage: "Manque d'eau et fuite",
};
const STATUTS: Record<string, string> = { start: "En cours", running: "En cours", end: "Terminé", stop: "Arrêté", pause: "En pause", fail: "Échec" };
const TYPES: Record<string, string> = { manual: "Manuel", schedule: "Programmé", cyclic: "Cyclique", timed: "Programmé" };
const MODES: Record<string, string> = { duration: "À la durée", capacity: "Au volume", volume: "Au volume" };

/**
 * Statistiques d'une vanne Zigbee2MQTT (ex. Sonoff SWV-ZF2), lues dans le dernier message reçu.
 * `voie` : suffixe de la voie (« 1 », « 2 »…) pour les champs propres à une voie (state_1, irrigation_schedule_status_1…).
 */
export function statsVanne(friendly: string, voie: string | null): VanneStats | null {
  const live = getLive(friendly);
  const raw = live?.raw;
  if (!raw) return null;
  const sfx = voie ? `_${voie}` : "";
  const tz = getIrrigationSettings().fuseau;
  const heure = (iso: unknown) => {
    const t = typeof iso === "string" ? Date.parse(iso) : NaN;
    return Number.isNaN(t) ? null : new Date(t).toLocaleString("fr-FR", { timeZone: tz, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  };

  const anomalie = txt(raw.valve_abnormal_state);
  const mode = txt(raw.irrigation_mode);
  const alarmes = isObj(raw.valve_alarm_settings) ? raw.valve_alarm_settings : null;
  const maj = isObj(raw.update) ? raw.update : null;

  const hasEnCours = num(raw[`real_time_irrigation_duration${sfx}`]) !== null || num(raw.real_time_irrigation_volume) !== null;
  const hasHeure = num(raw[`hour_irrigation_duration${sfx}`]) !== null || num(raw.hour_irrigation_volume) !== null;

  let cycle: VanneStats["cycle"] = null;
  const c = raw[`irrigation_schedule_status${sfx}`];
  if (isObj(c)) {
    const debut = typeof c.start_time === "string" ? Date.parse(c.start_time) : NaN;
    const fin = typeof c.actual_end_time === "string" ? Date.parse(c.actual_end_time) : NaN;
    const st = txt(c.schedule_status);
    const ty = txt(c.schedule_type);
    const mo = txt(c.irrigation_mode);
    cycle = {
      statut: st ? STATUTS[st] ?? st : "—",
      enCours: st === "start" || st === "running",
      declenchement: ty ? TYPES[ty] ?? ty : null,
      mode: mo ? MODES[mo] ?? mo : null,
      debut: heure(c.start_time),
      fin: heure(c.actual_end_time),
      dureeS: !Number.isNaN(debut) && !Number.isNaN(fin) && fin >= debut ? (fin - debut) / 1000 : null,
      volume: num(c.actual_irrigation_amount),
    };
  }

  return {
    ts: live?.ts ?? null,
    anomalie: anomalie ? { label: ANOMALIES[anomalie] ?? anomalie, alerte: anomalie !== "normal" } : null,
    verrou: raw.child_lock === "LOCK" ? true : raw.child_lock === "UNLOCK" ? false : null,
    unite: raw.irrigation_amount_unit === "gallon" ? "gal" : "L",
    enCours: hasEnCours ? { dureeS: num(raw[`real_time_irrigation_duration${sfx}`]), volume: num(raw.real_time_irrigation_volume) } : null,
    derniereHeure: hasHeure ? { dureeS: num(raw[`hour_irrigation_duration${sfx}`]), volume: num(raw.hour_irrigation_volume) } : null,
    cycle,
    reglages: {
      mode: mode ? MODES[mode] ?? mode : null,
      dureeS: num(raw.irrigation_duration),
      volume: (num(raw.irrigation_amount) ?? 0) > 0 ? num(raw.irrigation_amount) : null,
      alarmeFuite: alarmes ? { actif: alarmes.enable_alarm_water_leak === true, minutes: num(alarmes.alarm_water_leak_duration) } : null,
      alarmeManque: alarmes ? { actif: alarmes.enable_alarm_water_shortage === true, minutes: num(alarmes.alarm_water_shortage_duration) } : null,
      fermetureAuto: alarmes ? alarmes.enable_water_shortage_auto_close === true : null,
      reportPluie: heure(raw.rain_delay_end_datetime),
    },
    appareil: {
      batterie: num(raw.battery),
      signal: num(raw.linkquality),
      vu: heure(raw.last_seen),
      firmware: maj && num(maj.installed_version) !== null ? String(maj.installed_version) : null,
      majDispo: maj?.state === "available",
    },
  };
}
