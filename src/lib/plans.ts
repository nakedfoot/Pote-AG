/**
 * Plans de zones : un décor fixe (clôtures, cabanons, arbre, terrasse…) en mètres, sur lequel on place les carrés.
 * Repère : x vers l'est (à droite), y vers le fond du jardin (profondeur), origine au coin avant-gauche.
 * La vue isométrique est celle d'une personne placée devant, au niveau de la terrasse.
 */

export type Decor =
  | { type: "cabanon"; nom: string; x0: number; y0: number; x1: number; y1: number; h: number; style: "bleu" | "bois"; porte?: [number, number, number] }
  | { type: "arbre"; nom: string; x: number; y: number; rayon: number; h: number };

export type Scene = {
  id: string;
  nom: string;
  /** Sommets du terrain, sens horaire en vue du dessus */
  polygone: [number, number][];
  /** Clôtures : `h` = hauteur de la palissade en bois (0 = aucune), posée sur un muret de hauteur `mur` (m) */
  clotures: { a: [number, number]; b: [number, number]; h: number; mur?: number }[];
  /** Terrasse (au sol) de x0 à x1 (défaut : largeur du terrain) ; profondeur en fonction de t ∈ [0, 1] */
  terrasse: { x0: number; x1?: number; profondeur: (t: number) => number };
  /** Allée en béton le long du terrain (hors terrain : on n'y place pas de carré) */
  allee?: { x0: number; x1: number; y1: number };
  decor: Decor[];
};

const COTE_G = 10.05, COTE_D = 6, COTE_N = 11.7;
const LARGEUR = Math.sqrt(COTE_N ** 2 - (COTE_G - COTE_D) ** 2); // ≈ 10,98 m

/** Jardin derrière la maison : clôture bois de 2 m, un cabanon, un cerisier, une terrasse. */
const JARDIN_DERRIERE: Scene = {
  id: "jardin-derriere",
  nom: "Jardin derrière",
  polygone: [[0, 0], [LARGEUR, 0], [LARGEUR, COTE_D], [0, COTE_G]],
  clotures: [
    { a: [0, 0], b: [0, COTE_G], h: 2 },
    { a: [0, COTE_G], b: [LARGEUR, COTE_D], h: 2 },
  ],
  terrasse: { x0: 1.1, profondeur: (t) => 2.6 - 1.95 / (1 + Math.exp(-(t - 0.45) * 10)) },
  decor: [
    { type: "cabanon", nom: "Cabanon de jardin", x0: 0, y0: 6.9, x1: 2.1, y1: 9.0, h: 2, style: "bleu", porte: [0.7, 0.8, 1.7] },
    { type: "arbre", nom: "Cerisier", x: 5, y: 2.8, rayon: 0.75, h: 8 },
  ],
};

/** Jardin devant : muret de 40 cm à l'ouest, muret de 40 cm surmonté d'une palissade bois de 1,30 m au fond, allée en béton de 1 m à l'est, terrasse en béton. */
const JARDIN_DEVANT: Scene = {
  id: "jardin-devant",
  nom: "Jardin devant",
  polygone: [[0, 0], [7.27, 0], [7.27, 8.57], [0, 8.57]],
  clotures: [
    { a: [0, 0], b: [0, 8.57], h: 0, mur: 0.4 },
    { a: [0, 8.57], b: [7.27, 8.57], h: 1.3, mur: 0.4 },
  ],
  terrasse: { x0: 0, x1: 8.27, profondeur: () => 1.8 },
  allee: { x0: 7.27, x1: 8.27, y1: 8.57 },
  decor: [],
};

export const SCENES: Record<string, Scene> = { [JARDIN_DERRIERE.id]: JARDIN_DERRIERE, [JARDIN_DEVANT.id]: JARDIN_DEVANT };
export const getScene = (id: string | null | undefined): Scene | null => (id && SCENES[id]) || null;

/** Ordonnée du bord nord du terrain à l'abscisse x */
export function yNord(s: Scene, x: number): number {
  const [a, b] = [s.polygone[3], s.polygone[2]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}
export const largeurScene = (s: Scene) => s.polygone[1][0];
/** Largeur totale à dessiner (terrain + allée) */
export const largeurTotale = (s: Scene) => Math.max(largeurScene(s), s.allee?.x1 ?? 0, s.terrasse.x1 ?? 0);
/** Emprise au sol d'un carré (m) selon sa rotation (0, 90, 180 ou 270°, sens horaire) */
export const empreinte = (longueurCm: number | null, largeurCm: number | null, rot: number): { w: number; d: number } => {
  const l = (longueurCm ?? 120) / 100, w = (largeurCm ?? 120) / 100;
  return rot % 180 === 90 ? { w, d: l } : { w: l, d: w };
};

export type Rect = { x: number; y: number; w: number; d: number };
export const dansTerrain = (s: Scene, r: Rect) =>
  r.x >= -1e-6 && r.y >= -1e-6 && r.x + r.w <= largeurScene(s) + 1e-6 && r.y + r.d <= Math.min(yNord(s, r.x), yNord(s, r.x + r.w)) + 1e-6;
const inter = (a: Rect, b: Rect) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.d - 1e-6 && b.y < a.y + a.d - 1e-6;
/** Rectangles occupés par le décor (le houppier du cerisier n'est pas un obstacle : seul le tronc compte) */
export const obstacles = (s: Scene): Rect[] =>
  s.decor.map((d) => (d.type === "cabanon" ? { x: d.x0, y: d.y0, w: d.x1 - d.x0, d: d.y1 - d.y0 } : { x: d.x - 0.2, y: d.y - 0.2, w: 0.4, d: 0.4 }));
export const enCollision = (s: Scene, r: Rect, autres: Rect[]) => [...obstacles(s), ...autres].some((o) => inter(r, o));
