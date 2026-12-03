import { useId, type SVGProps } from "react";
import Plante3D from "@/components/Plante3D";
import { EPAISSEUR_CM, PIED_HAUTEUR_CM, PIED_SECTION_CM, type PlantDessin } from "@/lib/carres";

const W = 240, H = 160;
const PAD = { l: 30, r: 34, t: 10, b: 22 };
/** Inclinaison de la largeur (projection oblique) */
export const KX = 0.5, KY = 0.32;
const PLANCHE_CM = 15; // hauteur d'une planche, pour le dessin du bois
const PLANTE_MAX_CM = 250; // hauteur maximale dessinée, pour que le carré reste lisible

const cm = (n: number) => `${Number(n.toFixed(1))} cm`;
type Pt = [number, number];
const poly = (pts: Pt[]) => pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");

/**
 * Carré potager en bois vu en perspective, à l'échelle : longueur (face avant), largeur (profondeur)
 * et hauteur du cadre. Rendu réaliste en SVG pur (veinures du bois, terre, ombre portée, herbe).
 * Composant sans état, prévu pour être réutilisé (ex. vue potager).
 */
/** Géométrie du dessin (px). Avec `px` (pixels par cm) l'échelle est imposée et la taille du dessin en découle : sert à placer le carré dans une scène. */
export function geomCarre(
  longueur: number, largeur: number, hauteur: number | null, pieds: boolean, plants: PlantDessin[], px?: number, kx = KX, ky = KY,
) {
  const h = hauteur ?? 0;
  const lp = pieds ? PIED_HAUTEUR_CM : 0; // hauteur des pieds
  // Plants : y = 0 au fond du carré ; la hauteur dépasse du carré, on la compte dans l'emprise du dessin
  const pl = plants.map((p) => ({ ...p, hc: Math.min(PLANTE_MAX_CM, Math.max(4, p.hauteur)) }));
  const haut = pl.reduce((m, p) => Math.max(m, (1 - p.y) * largeur * ky + p.hc), largeur * ky);
  const ext = { x: longueur + largeur * kx, y: h + lp + haut };
  if (px) {
    const aw = ext.x * px, ah = ext.y * px;
    return { W: aw + PAD.l + PAD.r, H: ah + PAD.t + PAD.b, s: px, x0: PAD.l, yg: PAD.t + ah, h, lp, pl };
  }
  const aw = W - PAD.l - PAD.r, ah = H - PAD.t - PAD.b;
  const s = Math.min(aw / ext.x, ah / ext.y);
  return { W, H, s, x0: PAD.l + (aw - ext.x * s) / 2, yg: PAD.t + (ah + ext.y * s) / 2, h, lp, pl };
}

/**
 * Carré potager en bois vu en perspective, à l'échelle : longueur (face avant), largeur (profondeur)
 * et hauteur du cadre. Rendu réaliste en SVG pur (veinures du bois, terre, ombre portée, herbe).
 * Composant sans état, prévu pour être réutilisé (ex. vue potager).
 * `px` : échelle imposée en pixels par cm (scène de zone) ; `cotes` : afficher les dimensions ; `kx`/`ky` : inclinaison.
 */
export default function CarreGraphic({
  longueur, largeur, hauteur, pieds = false, plants = [], className = "w-full", px, cotes = true, kx = KX, ky = KY, svgProps, sceneSol = false,
}: {
  longueur: number | null; largeur: number | null; hauteur: number | null; pieds?: boolean; plants?: PlantDessin[]; className?: string;
  px?: number; cotes?: boolean; kx?: number; ky?: number; svgProps?: SVGProps<SVGSVGElement>;
  /** Posé dans une scène : pas de rond d'herbe, ombre uniquement sur le côté droit (sans pieds) */
  sceneSol?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (!longueur || !largeur) {
    if (px) return null;
    return (
      <div className={`flex items-center justify-center rounded-lg bg-black/5 text-center text-xs text-muted dark:bg-white/5 ${className}`} style={{ aspectRatio: `${W} / ${H}` }}>
        Longueur et largeur à renseigner
      </div>
    );
  }
  const { W: vw, H: vh, s, x0, yg, h, lp, pl } = geomCarre(longueur, largeur, hauteur, pieds, plants, px, kx, ky);
  const L = longueur * s, D = largeur * s, Hh = h * s, Lp = lp * s;
  const yb = yg - Lp; // bas de la face avant du cadre
  const dx = D * kx, dy = D * ky;
  const yt = yb - Hh; // niveau du dessus du cadre

  // Point sur le plan du dessus : u le long de la longueur, v en profondeur (en px)
  const top = (u: number, v: number): Pt => [x0 + u + v * kx, yt - v * ky];

  // Épaisseur du cadre (≈ 3 cm), terre légèrement en contrebas
  // t : épaisseur des planches (2,1 cm, à l'échelle) mesurée sur la longueur. Les rebords gauche/droite sont
  // inclinés par la perspective : leur épaisseur perpendiculaire vaut t·sin(θ). En profondeur (v), on choisit tv pour
  // que les rebords avant/arrière aient exactement la même épaisseur apparente (tv·KY = t·sin(θ) → tv = t / |(KX, KY)|).
  const t = Math.min(Math.max(EPAISSEUR_CM * s, 1.2), L / 4, D / 6);
  const tv = t / Math.hypot(kx, ky);
  const creux = h > 0 ? Math.min(Hh * 0.25, 7) : 0;
  const soil = (pts: Pt[]) => pts.map(([x, y]) => [x, y + creux] as Pt);

  const front: Pt[] = [[x0, yb], [x0 + L, yb], [x0 + L, yt], [x0, yt]];
  const side: Pt[] = [[x0 + L, yb], [x0 + L + dx, yb - dy], [x0 + L + dx, yt - dy], [x0 + L, yt]];
  const rim: Pt[] = [top(0, 0), top(L, 0), top(L, D), top(0, D)];
  const inner: Pt[] = [top(t, tv), top(L - t, tv), top(L - t, D - tv), top(t, D - tv)];
  const terre = soil(inner);
  const paroiFond: Pt[] = [inner[3], inner[2], terre[2], terre[3]]; // face intérieure de la planche du fond
  const paroiGauche: Pt[] = [inner[0], inner[3], terre[3], terre[0]];

  // Joints entre planches
  const n = h > 0 ? Math.min(8, Math.max(1, Math.round(h / PLANCHE_CM))) : 0;
  const joints = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n);

  // Plants posés sur la terre (du fond vers l'avant), masqués par la planche avant sous le niveau du rebord
  const lTerre = L - 2 * t, dTerre = D - 2 * tv;
  const rendus = [...pl]
    .sort((a, b) => a.y - b.y)
    .map((p) => {
      const [bx, by] = top(t + p.x * lTerre, tv + (1 - p.y) * dTerre);
      return { p, bx, by: by + creux };
    });
  const yRebordAvant = top(0, tv)[1];

  const ombre: Pt[] = sceneSol && !pieds
    ? [[x0 + L, yg], [x0 + L + dx, yg - dy], [x0 + L + dx + Hh * 0.7, yg - dy], [x0 + L + Hh * 0.7, yg]]
    : [[x0 + 4, yg + 2], [x0 + L + 4, yg + 2], [x0 + L + dx + 7, yg - dy + 3], [x0 + dx + 6, yg - dy + 3]];

  // Pieds : quatre poteaux carrés aux coins, du fond vers l'avant
  const a = Math.min(Math.max(PIED_SECTION_CM * s, 2), L / 3, D / 3);
  const sol = (u: number, v: number): Pt => [x0 + u + v * kx, yg - v * ky];
  const poteaux = pieds
    ? [[0, D - a], [L - a, D - a], [0, 0], [L - a, 0]].map(([u, v]) => {
        const p0 = sol(u, v), p1 = sol(u + a, v), p2 = sol(u + a, v + a);
        const up = (p: Pt): Pt => [p[0], p[1] - Lp];
        return { avant: [p0, p1, up(p1), up(p0)] as Pt[], droite: [p1, p2, up(p2), up(p1)] as Pt[] };
      })
    : [];
  const f = (name: string) => `url(#${name}${uid})`;
  const label = "fill-muted text-[10px]";

  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} className={px ? undefined : className} {...svgProps} role="img" aria-label={`Carré de ${cm(longueur)} sur ${cm(largeur)}${hauteur ? `, hauteur ${cm(hauteur)}` : ""}`}>
      <defs>
        {/* Veinures du bois : bruit étiré horizontalement */}
        <filter id={`grain${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.55" numOctaves="3" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.18  0 0 0 0 0.09  0 0 0 0 0.03  1.5 0 0 0 -0.4" result="c" />
          <feComposite in="c" in2="SourceAlpha" operator="in" />
        </filter>
        {/* Terre : grain fin brun, opaque */}
        <filter id={`terre${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="11" result="n" />
          <feColorMatrix in="n" type="matrix" values="0.5 0 0 0 0.04  0.34 0 0 0 0.025  0.21 0 0 0 0.012  0 0 0 0 1" result="c" />
          <feComposite in="c" in2="SourceAlpha" operator="in" />
        </filter>
        {/* Herbe */}
        <filter id={`herbe${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.7 0.5" numOctaves="2" seed="4" result="n" />
          <feColorMatrix in="n" type="matrix" values="0.3 0 0 0 0.06  0.55 0 0 0 0.2  0.2 0 0 0 0.04  0 0 0 0 1" result="c" />
          <feComposite in="c" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`flou${uid}`} x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="2.5" /></filter>
        <linearGradient id={`bois${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a566" /><stop offset="1" stopColor="#b97f45" />
        </linearGradient>
        <linearGradient id={`boisCote${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a8703a" /><stop offset="1" stopColor="#80522a" />
        </linearGradient>
        <linearGradient id={`dessus${uid}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#e6b97b" /><stop offset="1" stopColor="#c58d52" />
        </linearGradient>
        <linearGradient id={`ombreTerre${uid}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </linearGradient>
        <radialGradient id={`sol${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#6aa84f" stopOpacity="0.55" /><stop offset="1" stopColor="#6aa84f" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`ouv${uid}`}><polygon points={poly(inner)} /></clipPath>
        <radialGradient id={`leafL${uid}`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#8ed45a" /><stop offset="1" stopColor="#3f8f2e" /></radialGradient>
        <radialGradient id={`leafD${uid}`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#58a83c" /><stop offset="1" stopColor="#2a6a22" /></radialGradient>
        <linearGradient id={`trunk${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a5d36" /><stop offset="1" stopColor="#4e331c" /></linearGradient>
        <clipPath id={`plantes${uid}`}><rect x="0" y="0" width={vw} height={Math.max(0, yRebordAvant)} /></clipPath>
        <clipPath id={`clipHerbe${uid}`}><rect x="0" y="0" width={vw} height={vh} /></clipPath>
      </defs>

      {/* Sol herbeux et ombre portée */}
      {!sceneSol && <g clipPath={`url(#clipHerbe${uid})`}>
        <ellipse cx={x0 + (L + dx) / 2} cy={yg - dy / 2 + 2} rx={Math.min(vw / 2, (L + dx) / 2 + 28)} ry={Math.min(vh / 2, dy / 2 + 22)} fill={`url(#sol${uid})`} />
        <ellipse cx={x0 + (L + dx) / 2} cy={yg - dy / 2 + 2} rx={Math.min(vw / 2, (L + dx) / 2 + 28)} ry={Math.min(vh / 2, dy / 2 + 22)} fill="#fff" filter={f("herbe")} opacity="0.35" />
      </g>}
      <polygon points={poly(ombre)} fill="#000" opacity="0.4" filter={f("flou")} />

      {poteaux.map((p, i) => (
        <g key={i}>
          <polygon points={poly(p.avant)} fill="#b98348" />
          <polygon points={poly(p.avant)} fill="#fff" filter={f("grain")} />
          <polygon points={poly(p.droite)} fill="#7d4f27" />
          <polygon points={poly(p.droite)} fill="#fff" filter={f("grain")} />
          <polygon points={poly(p.avant)} fill="none" stroke="#3a210d" strokeOpacity="0.7" strokeWidth={0.7} strokeLinejoin="round" />
          <polygon points={poly(p.droite)} fill="none" stroke="#3a210d" strokeOpacity="0.7" strokeWidth={0.7} strokeLinejoin="round" />
        </g>
      ))}

      {h > 0 && (
        <>
          {/* Face avant */}
          <polygon points={poly(front)} fill={f("bois")} />
          <polygon points={poly(front)} fill="#fff" filter={f("grain")} />
          {joints.map((j, i) => (
            <line key={i} x1={x0} x2={x0 + L} y1={yb - Hh * j} y2={yb - Hh * j} stroke="#4a2c12" strokeOpacity="0.75" strokeWidth={0.9} />
          ))}
          <line x1={x0} x2={x0 + L} y1={yt + 0.5} y2={yt + 0.5} stroke="#fff" strokeOpacity="0.35" strokeWidth={0.8} />
          {/* Face droite, dans l'ombre */}
          <polygon points={poly(side)} fill={f("boisCote")} />
          <polygon points={poly(side)} fill="#fff" filter={f("grain")} />
          {joints.map((j, i) => (
            <line key={i} x1={x0 + L} x2={x0 + L + dx} y1={yb - Hh * j} y2={yb - dy - Hh * j} stroke="#3a210d" strokeOpacity="0.8" strokeWidth={0.9} />
          ))}
          <polygon points={poly(side)} fill="#000" opacity="0.08" />
          <polygon points={poly(front)} fill="none" stroke="#4a2c12" strokeOpacity="0.6" strokeWidth={0.8} strokeLinejoin="round" />
          <polygon points={poly(side)} fill="none" stroke="#3a210d" strokeOpacity="0.6" strokeWidth={0.8} strokeLinejoin="round" />
        </>
      )}

      {/* Dessus : rebord en bois, puis terre en contrebas */}
      <polygon points={poly(rim)} fill={f("dessus")} />
      <polygon points={poly(rim)} fill="#fff" filter={f("grain")} />
      <polygon points={poly(rim)} fill="none" stroke="#4a2c12" strokeOpacity="0.6" strokeWidth={0.8} strokeLinejoin="round" />
      <polygon points={poly(inner)} fill="#2a1a0e" />
      {/* Tout l'intérieur est rogné à l'ouverture : la terre, en contrebas, ne recouvre jamais les rebords avant et droit */}
      <g clipPath={f("ouv")}>
      <polygon points={poly(terre)} fill="#fff" filter={f("terre")} />
      {/* Parois intérieures visibles */}
      {creux > 0 && (
        <>
          <polygon points={poly(paroiFond)} fill="#7a4d27" />
          <polygon points={poly(paroiGauche)} fill="#8d5a2e" />
        </>
      )}
      {/* Ombre des parois sur la terre */}
      <polygon points={poly(terre)} fill={`url(#ombreTerre${uid})`} />
      <polygon points={poly(terre)} fill="none" stroke="#1a0f06" strokeOpacity="0.5" strokeWidth={0.6} />
      </g>

      {/* Plants */}
      {rendus.length > 0 && (
        <g clipPath={f("plantes")}>
          {rendus.map(({ p, bx, by }) => (
            <Plante3D key={`${p.id}-${p.k ?? 0}`} type={p.type} x={bx} y={by} hcm={p.hc} esp={p.espacement} fruit={p.fruit} fleurs={p.fleurs} s={s} id={p.id + (p.k ?? 0) * 1009} uid={uid} />
          ))}
        </g>
      )}

      {cotes && (
        <>
      <text x={x0 + L / 2} y={yg + 14} textAnchor="middle" className={label}>{cm(longueur)}</text>
      <text x={x0 + L + dx + 4} y={yt - dy / 2 + 3} className={label}>{cm(largeur)}</text>
      {h > 0 && <text x={x0 - 4} y={yb - Hh / 2 + 3} textAnchor="end" className={label}>{cm(h)}</text>}
        </>
      )}
    </svg>
  );
}
