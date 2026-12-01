import { all } from "./db";
import { libelleMois, parseMois } from "./botanique";
import { listProjets } from "./calendrier";
import { listPlants } from "./queries";

/** Actions résumées sur la synthèse (la floraison et la fructification n'y figurent pas). */
export const ACTIONS_SYNTHESE = {
  semis: { label: "Semis", icone: "🌰", col: "mois_semis" },
  plantation: { label: "Plantation", icone: "🌱", col: "mois_plantation" },
  recolte: { label: "Récolte", icone: "🧺", col: "mois_recolte" },
  taille: { label: "Taille", icone: "✂️", col: "mois_taille" },
} as const;
export type ActionSynthese = keyof typeof ACTIONS_SYNTHESE;
const CLES = Object.keys(ACTIONS_SYNTHESE) as ActionSynthese[];

export type ProchaineAction = {
  kind: "plant" | "projet";
  id: number;
  nom: string;
  /** « mars – mai » */
  quand: string;
  /** La période est en cours ce mois-ci */
  enCours: boolean;
  /** Nombre de mois avant le début de la période (0 si en cours) */
  dans: number;
};

/** Mois (1-12) couverts par une plage de dates ISO, dans l'année donnée. */
function moisDePlage(debut: string, fin: string, annee: number): number[] {
  const d = debut.slice(0, 4) < String(annee) ? 1 : Number(debut.slice(5, 7));
  const f = fin.slice(0, 4) > String(annee) ? 12 : Number(fin.slice(5, 7));
  return Array.from({ length: Math.max(0, f - d + 1) }, (_, i) => d + i);
}

/** Prochaine période (suite de mois consécutifs, circulaire) à partir du mois courant. */
function prochainePeriode(mois: number[], courant: number): { mois: number[]; dans: number } | null {
  if (mois.length === 0) return null;
  const set = new Set(mois);
  if (set.size === 12) return { mois: [...set], dans: 0 };
  // Premier mois à partir de maintenant qui est dans l'ensemble
  for (let k = 0; k < 12; k++) {
    const m = ((courant - 1 + k) % 12) + 1;
    if (!set.has(m)) continue;
    // Si la période est déjà commencée (mois précédent inclus), on remonte à son début
    let debut = m;
    if (k === 0) {
      while (set.has(debut === 1 ? 12 : debut - 1)) debut = debut === 1 ? 12 : debut - 1; // set.size < 12 : s'arrête
    }
    const run: number[] = [];
    let c = debut;
    while (set.has(c) && run.length < 12) { run.push(c); c = c === 12 ? 1 : c + 1; }
    return { mois: run, dans: k };
  }
  return null;
}

/** Prochaines actions du calendrier (semis, plantation, récolte, taille), par action, de la plus proche à la plus lointaine. */
export function prochainesActions(now = new Date()): Record<ActionSynthese, ProchaineAction[]> {
  const annee = now.getFullYear();
  const courant = now.getMonth() + 1;
  const aujourdhui = now.toISOString().slice(0, 10);

  // Dates saisies à la main dans le calendrier : elles remplacent les mois de la fiche, tant qu'elles ne sont pas passées.
  const manuel = new Map<string, number[]>();
  for (const e of all<{ plant_id: number | null; projet_id: number | null; action: string; debut: string; fin: string }>(
    "SELECT plant_id, projet_id, action, debut, fin FROM cal_entree WHERE fin >= ? AND debut <= ?", aujourdhui, `${annee}-12-31`,
  )) {
    const cle = `${e.plant_id !== null ? "plant" : "projet"}-${e.plant_id ?? e.projet_id}-${e.action}`;
    manuel.set(cle, [...(manuel.get(cle) ?? []), ...moisDePlage(e.debut, e.fin, annee)]);
  }

  const sortie = { semis: [], plantation: [], recolte: [], taille: [] } as Record<ActionSynthese, ProchaineAction[]>;
  const ajouter = (kind: "plant" | "projet", id: number, nom: string, ligne: Record<string, unknown>) => {
    for (const k of CLES) {
      const col = ACTIONS_SYNTHESE[k].col;
      if (!(col in ligne)) continue;
      const mois = manuel.get(`${kind}-${id}-${k}`) ?? parseMois(ligne[col] as string | null);
      const p = prochainePeriode(parseMois(mois), courant);
      if (p) sortie[k].push({ kind, id, nom, quand: libelleMois(p.mois), enCours: p.dans === 0, dans: p.dans });
    }
  };

  for (const p of listPlants()) {
    if (p.statut === "termine") continue;
    ajouter("plant", p.id, p.variete ? `${p.nom} · ${p.variete}` : p.nom, p as unknown as Record<string, unknown>);
  }
  for (const p of listProjets()) ajouter("projet", p.id, p.nom, p as unknown as Record<string, unknown>);

  for (const k of CLES) sortie[k].sort((a, b) => a.dans - b.dans || a.nom.localeCompare(b.nom, "fr"));
  return sortie;
}
