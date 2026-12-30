import { getLive } from "./live";
import { getIrrigationSettings } from "./settings";

export type LigneStat = { label: string; valeur: string; alerte?: boolean };
export type GroupeStats = { titre: string; lignes: LigneStat[] };
export type VanneStats = { ts: number | null; groupes: GroupeStats[] };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const txt = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);

const mmss = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")} s` : `${Math.round(s)} s`);
const arrondi = (v: number) => String(Math.round(v * 10) / 10);

const ANOMALIES: Record<string, string> = {
  normal: "Normal",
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
  const unite = raw.irrigation_amount_unit === "gallon" ? "gal" : "L";
  const groupes: GroupeStats[] = [];
  const add = (titre: string, lignes: (LigneStat | null)[]) => {
    const l = lignes.filter((x): x is LigneStat => x !== null);
    if (l.length) groupes.push({ titre, lignes: l });
  };
  const l = (label: string, valeur: string | null, alerte = false): LigneStat | null => (valeur === null ? null : { label, valeur, alerte });

  const anomalie = txt(raw.valve_abnormal_state);
  add("État de la vanne", [
    anomalie ? l("Anomalie", ANOMALIES[anomalie] ?? anomalie, anomalie !== "normal") : null,
    l("Verrou enfant", raw.child_lock === "LOCK" ? "Activé" : raw.child_lock === "UNLOCK" ? "Désactivé" : null),
    l("Report pluie jusqu'au", heure(raw.rain_delay_end_datetime)),
  ]);

  const duree = num(raw[`real_time_irrigation_duration${sfx}`]);
  const vol = num(raw.real_time_irrigation_volume);
  const reel = num(raw[`actual_irrigation_amount${sfx}`]);
  add("Arrosage en cours", [
    l("Durée", duree !== null ? mmss(duree) : null),
    l("Volume", vol !== null ? `${arrondi(vol)} ${unite}` : null),
    l("Volume du dernier arrosage", reel !== null ? `${arrondi(reel)} ${unite}` : null),
  ]);

  const hDuree = num(raw[`hour_irrigation_duration${sfx}`]);
  const hVol = num(raw.hour_irrigation_volume);
  add("Dernière heure", [
    l("Durée d'arrosage", hDuree !== null ? mmss(hDuree) : null),
    l("Volume", hVol !== null ? `${arrondi(hVol)} ${unite}` : null),
  ]);

  const cycle = raw[`irrigation_schedule_status${sfx}`];
  if (isObj(cycle)) {
    const debut = typeof cycle.start_time === "string" ? Date.parse(cycle.start_time) : NaN;
    const fin = typeof cycle.actual_end_time === "string" ? Date.parse(cycle.actual_end_time) : NaN;
    const st = txt(cycle.schedule_status);
    const ty = txt(cycle.schedule_type);
    const mo = txt(cycle.irrigation_mode);
    const q = num(cycle.actual_irrigation_amount);
    add("Dernier cycle", [
      l("Statut", st ? STATUTS[st] ?? st : null),
      l("Déclenchement", ty ? TYPES[ty] ?? ty : null),
      l("Mode", mo ? MODES[mo] ?? mo : null),
      l("Début", heure(cycle.start_time)),
      l("Fin", heure(cycle.actual_end_time)),
      l("Durée réelle", !Number.isNaN(debut) && !Number.isNaN(fin) && fin >= debut ? mmss((fin - debut) / 1000) : null),
      l("Volume", q !== null ? `${arrondi(q)} ${unite}` : null),
    ]);
  }

  const alarmes = raw.valve_alarm_settings;
  const mode = txt(raw.irrigation_mode);
  const dureeDef = num(raw.irrigation_duration);
  const volDef = num(raw.irrigation_amount);
  add("Réglages de la vanne", [
    l("Mode par défaut", mode ? MODES[mode] ?? mode : null),
    l("Durée par défaut", dureeDef !== null ? mmss(dureeDef) : null),
    l("Volume par défaut", volDef !== null && volDef > 0 ? `${arrondi(volDef)} ${unite}` : null),
    isObj(alarmes) ? l("Alarme fuite", alarmes.enable_alarm_water_leak ? `Activée (${num(alarmes.alarm_water_leak_duration) ?? "?"} min)` : "Désactivée") : null,
    isObj(alarmes) ? l("Alarme manque d'eau", alarmes.enable_alarm_water_shortage ? `Activée (${num(alarmes.alarm_water_shortage_duration) ?? "?"} min)` : "Désactivée") : null,
    isObj(alarmes) ? l("Fermeture auto si manque d'eau", alarmes.enable_water_shortage_auto_close ? "Oui" : "Non") : null,
  ]);

  const batterie = num(raw.battery);
  const signal = num(raw.linkquality);
  const maj = raw.update;
  const majDispo = isObj(maj) && maj.state === "available";
  add("Appareil", [
    l("Batterie", batterie !== null ? `${batterie} %` : null, batterie !== null && batterie <= 20),
    l("Signal", signal !== null ? `${signal} / 255` : null),
    l("Vu pour la dernière fois", heure(raw.last_seen)),
    isObj(maj) && num(maj.installed_version) !== null ? l("Micrologiciel", majDispo ? `${maj.installed_version} → ${maj.latest_version} disponible` : String(maj.installed_version)) : null,
  ]);

  return { ts: live?.ts ?? null, groupes };
}
