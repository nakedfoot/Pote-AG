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
  /** Hauteur des clôtures (m) : ouest et nord */
  clotures: { a: [number, number]; b: [number, number]; h: number }[];
  /** Terrasse (au sol) : fonction de la largeur du jardin */
  terrasse: { x0: number; profondeur: (t: number) => number };
  decor: Decor[];
};

const COTE_G = 10.05, COTE_D = 6, COTE_N = 11.7;
const LARGEUR = Math.sqrt(COTE_N ** 2 - (COTE_G - COTE_D) ** 2); // ≈ 10,98 m

/** Jardin derrière la maison : clôture bois de 2 m, deux cabanons, un composteur, un cerisier, une terrasse. */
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
    { type: "cabanon", nom: "Composteur", x0: 0, y0: 1.45, x1: 0.6, y1: 2.05, h: 0.9, style: "bois" },
    { type: "cabanon", nom: "Cabanon à bois", x0: 0, y0: 0, x1: 1.1, y1: 1.3, h: 1.8, style: "bois", porte: [0.15, 0.7, 1.5] },
    { type: "arbre", nom: "Cerisier", x: 5, y: 2.8, rayon: 0.75, h: 8 },
  ],
};

export const SCENES: Record<string, Scene> = { [JARDIN_DERRIERE.id]: JARDIN_DERRIERE };
export const getScene = (id: string | null | undefined): Scene | null => (id && SCENES[id]) || null;

/** Ordonnée du bord nord du terrain à l'abscisse x */
export function yNord(s: Scene, x: number): number {
  const [a, b] = [s.polygone[3], s.polygone[2]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}
export const largeurScene = (s: Scene) => s.polygone[1][0];
/** Emprise au sol d'un carré (m) selon sa rotation (0 ou 90°) */
export const empreinte = (longueurCm: number | null, largeurCm: number | null, rot: number): { w: number; d: number } => {
  const l = (longueurCm ?? 120) / 100, w = (largeurCm ?? 120) / 100;
  return rot === 90 ? { w, d: l } : { w: l, d: w };
};

export type Rect = { x: number; y: number; w: number; d: number };
export const dansTerrain = (s: Scene, r: Rect) =>
  r.x >= -1e-6 && r.y >= -1e-6 && r.x + r.w <= largeurScene(s) + 1e-6 && r.y + r.d <= Math.min(yNord(s, r.x), yNord(s, r.x + r.w)) + 1e-6;
const inter = (a: Rect, b: Rect) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.d - 1e-6 && b.y < a.y + a.d - 1e-6;
/** Rectangles occupés par le décor (le houppier du cerisier n'est pas un obstacle : seul le tronc compte) */
export const obstacles = (s: Scene): Rect[] =>
  s.decor.map((d) => (d.type === "cabanon" ? { x: d.x0, y: d.y0, w: d.x1 - d.x0, d: d.y1 - d.y0 } : { x: d.x - 0.2, y: d.y - 0.2, w: 0.4, d: 0.4 }));
export const enCollision = (s: Scene, r: Rect, autres: Rect[]) => [...obstacles(s), ...autres].some((o) => inter(r, o));
