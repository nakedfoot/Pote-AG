// Types et constantes du calendrier global (utilisables côté client et serveur).
/** Actions affichées dans le calendrier global. */
export const ACTIONS = {
  semis: { label: "Semis", icone: "🌰", col: "mois_semis", couleur: "bg-lime-600" },
  plantation: { label: "Plantation", icone: "🌱", col: "mois_plantation", couleur: "bg-green-600" },
  floraison: { label: "Floraison", icone: "🌸", col: "mois_floraison", couleur: "bg-pink-500" },
  fructification: { label: "Fructification", icone: "🍅", col: "mois_fructification", couleur: "bg-red-500" },
  recolte: { label: "Récolte", icone: "🧺", col: "mois_recolte", couleur: "bg-amber-500" },
} as const;
export type ActionKey = keyof typeof ACTIONS;
export const ACTION_KEYS = Object.keys(ACTIONS) as ActionKey[];
/** Un plant envisagé n'a que ces actions (semis et plantation surtout). */
export const ACTIONS_PROJET: ActionKey[] = ["semis", "plantation", "recolte"];

export type Plage = { debut: string; fin: string }; // YYYY-MM-DD
export type Voie = {
  /** Dates issues de la fiche (mois de l'année affichée) */
  defaut: Plage[];
  /** Dates saisies à la main pour cette année ; null = aucune (on affiche celles de la fiche) */
  manuel: Plage[] | null;
  /** Dates réelles du plant (semis fait, plantation faite, récolte prévue) */
  reel: string | null;
};
export type Ligne = {
  kind: "plant" | "projet";
  id: number;
  nom: string;
  sous: string | null;
  actions: ActionKey[];
  voies: Partial<Record<ActionKey, Voie>>;
};
