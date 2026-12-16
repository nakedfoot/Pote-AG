import { all } from "./db";
import { parseMois } from "./botanique";
import { ACTIONS, ACTION_KEYS, ACTIONS_PROJET, type ActionKey, type Ligne, type Plage } from "./calendrier-shared";
import { listPlants } from "./queries";

const pad = (n: number) => String(n).padStart(2, "0");
const finDeMois = (annee: number, mois: number) => new Date(Date.UTC(annee, mois, 0)).getUTCDate();

/** Mois "3,4,5" -> plages de l'année donnée (une plage par suite de mois consécutifs). */
export function plagesDepuisMois(v: string | null | undefined, annee: number): Plage[] {
  const mois = parseMois(v);
  const out: Plage[] = [];
  let i = 0;
  while (i < mois.length) {
    let j = i;
    while (j + 1 < mois.length && mois[j + 1] === mois[j] + 1) j++;
    out.push({ debut: `${annee}-${pad(mois[i])}-01`, fin: `${annee}-${pad(mois[j])}-${pad(finDeMois(annee, mois[j]))}` });
    i = j + 1;
  }
  return out;
}

type Entree = { plant_id: number | null; projet_id: number | null; action: ActionKey; debut: string; fin: string };
type Projet = { id: number; nom: string; notes: string | null; mois_semis: string | null; mois_plantation: string | null; mois_recolte: string | null };

export const listProjets = () => all<Projet>("SELECT * FROM projet_plant ORDER BY nom");

/** Lignes du calendrier pour une année : plants du jardin puis plants envisagés. */
export function lignesCalendrier(annee: number): { plants: Ligne[]; projets: Ligne[] } {
  const a = `${annee}-01-01`;
  const b = `${annee}-12-31`;
  const entrees = all<Entree>("SELECT plant_id, projet_id, action, debut, fin FROM cal_entree WHERE fin >= ? AND debut <= ? ORDER BY debut", a, b);
  const manuel = (kind: "plant" | "projet", id: number, action: ActionKey): Plage[] | null => {
    const l = entrees.filter((e) => e.action === action && (kind === "plant" ? e.plant_id === id : e.projet_id === id));
    return l.length ? l.map((e) => ({ debut: e.debut, fin: e.fin })) : null;
  };
  const dansAnnee = (d: string | null) => (d && d.slice(0, 4) === String(annee) ? d.slice(0, 10) : null);
  const moisDeAnnee = (d: string | null) => {
    const s = dansAnnee(d);
    return s ? Number(s.slice(5, 7)) : null;
  };

  const tous = listPlants();
  const aunCarre = new Set(tous.filter((p) => p.carre_id !== null).map((p) => p.id));
  const lignes = tous.map<Ligne>((p) => {
    // Le calendrier indique quand agir : seules les dates à venir (récolte prévue) sont repérées,
    // pas le semis ni la plantation déjà effectués.
    const reels: Partial<Record<ActionKey, string | null>> = {
      plantation: dansAnnee(p.date_plantation_prevue),
      recolte: dansAnnee(p.date_recolte_prevue),
    };
    const moisPrevus: Partial<Record<ActionKey, number | null>> = {
      plantation: moisDeAnnee(p.date_plantation_prevue),
      recolte: moisDeAnnee(p.date_recolte_prevue),
    };
    return {
      kind: "plant",
      id: p.id,
      nom: p.variete ? `${p.nom} · ${p.variete}` : p.nom,
      sous: [p.zone_nom, p.carre_nom].filter(Boolean).join(" › ") || null,
      actions: ACTION_KEYS,
      voies: Object.fromEntries(
        ACTION_KEYS.map((k) => {
          const base = (p as unknown as Record<string, string | null>)[ACTIONS[k].col];
          const extra = moisPrevus[k];
          const mois = extra ? [base, String(extra)].filter(Boolean).join(",") : base;
          return [
            k,
            { defaut: plagesDepuisMois(mois, annee), manuel: manuel("plant", p.id, k), reel: reels[k] ?? null },
          ];
        }),
      ),
    };
  });

  // Un plant sans zone/carré n'est pas encore au jardin : il rejoint les plants à envisager.
  const plants = lignes.filter((l) => aunCarre.has(l.id));
  const sansCarre = lignes.filter((l) => !aunCarre.has(l.id));

  const projets = listProjets().map<Ligne>((p) => ({
    kind: "projet",
    id: p.id,
    nom: p.nom,
    sous: p.notes,
    actions: ACTIONS_PROJET,
    voies: Object.fromEntries(
      ACTIONS_PROJET.map((k) => [
        k,
        { defaut: plagesDepuisMois((p as unknown as Record<string, string | null>)[ACTIONS[k].col], annee), manuel: manuel("projet", p.id, k), reel: null },
      ]),
    ),
  }));

  return { plants, projets: [...sansCarre, ...projets] };
}
