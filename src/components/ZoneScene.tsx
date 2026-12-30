import { useId, type ReactNode } from "react";
import CarreGraphic, { geomCarre } from "@/components/CarreGraphic";
import Plante3D from "@/components/Plante3D";
import type { PlantDessin } from "@/lib/carres";
import { empreinte, largeurScene, largeurTotale, type Decor, type Scene } from "@/lib/plans";

/** Carré placé dans la scène (position et rotation en m / degrés), avec les relevés à afficher sous lui. */
export type CarrePlace = {
  id: number; nom: string; longueur_cm: number | null; largeur_cm: number | null; hauteur_cm: number | null; pieds: boolean;
  plants: PlantDessin[]; x: number; y: number; rot: number;
  /** Texte de relevé (ex. « 42 % ») ; null = pas de mesure */
  sol: string | null; lumiere: string | null;
};

// Projection oblique de la scène (face avant à l'échelle, profondeur vers le haut à droite)
const KX = 0.6, KY = 0.38;
const S = 70; // px par m
const X0 = 30;
const STROKE = { stroke: "#3a210d", strokeOpacity: 0.6, strokeWidth: 0.8, strokeLinejoin: "round" as const };

type Pt = [number, number];
type Box = { x0: number; y0: number; x1: number; y1: number };
type Etiquette = { c: CarrePlace; cx: number; ay: number; lw: number; lh: number; legende: string; corps: Box };
const croise = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const pts = (a: Pt[]) => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

/**
 * Vue isométrique d'une zone : décor fixe du plan (terrain, clôtures, cabanons, arbre, terrasse) et carrés posés dessus,
 * dans le même style que le dessin d'un carré. Vue depuis l'avant (la terrasse), les carrés lointains sont dessinés d'abord.
 */
export default function ZoneScene({ scene, carres, className = "w-full" }: { scene: Scene; carres: CarrePlace[]; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  // Hauteur dessinée au-dessus du sol : clôtures, cabanons, arbres (les carrés restent plus bas) ; la ligne de sol YG s'en déduit
  const haut = Math.max(
    1,
    ...scene.clotures.map((c) => Math.max(c.a[1], c.b[1]) * KY + (c.mur ?? 0) + c.h),
    ...scene.decor.map((d) => (d.type === "cabanon" ? d.y1 * KY + d.h : d.y * KY + d.h)),
    ...scene.polygone.map(([, y]) => y * KY + 1.5),
  );
  const YG = Math.ceil(haut * S) + 40;
  const P = (x: number, y: number, z = 0): Pt => [X0 + (x + y * KX) * S, YG - (y * KY + z) * S];
  const f = (n: string) => `url(#${n}${uid})`;
  const LARG = largeurScene(scene);
  const YL = scene.polygone[3][1];
  const LT = largeurTotale(scene), XT = scene.terrasse.x1 ?? LARG;
  const maxX = Math.max(P(LT, 0)[0], P(LT, scene.allee?.y1 ?? scene.polygone[2][1])[0]);
  const vw = Math.max(maxX, P(0, YL)[0]) + 40, vh = YG + 50;

  const palette = {
    bleu: { front: f("bleu"), side: f("bleuCote"), top: f("bleuDessus"), planches: true },
    bois: { front: f("bois"), side: f("boisCote"), top: f("dessus"), planches: true },
  } as const;

  const boite = (d: Extract<Decor, { type: "cabanon" }>, key: string): ReactNode => {
    const c = palette[d.style];
    const { x0, y0, x1, y1, h } = d;
    const fr: Pt[] = [P(x0, y0), P(x1, y0), P(x1, y0, h), P(x0, y0, h)];
    const sd: Pt[] = [P(x1, y0), P(x1, y1), P(x1, y1, h), P(x1, y0, h)];
    const tp: Pt[] = [P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)];
    const n = Math.max(1, Math.round(h / 0.15));
    const joints = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n);
    return (
      <g key={key}>
        <polygon points={pts([P(x0 + 0.1, y0 - 0.05), P(x1 + 0.35, y0 - 0.05), P(x1 + 0.35 + (y1 - y0) * 0.4, y1), P(x0 + 0.15, y1)])} fill="#000" opacity={0.28} filter={f("flou")} />
        <polygon points={pts(fr)} fill={c.front} />
        <polygon points={pts(fr)} fill="#fff" filter={f("grain")} />
        {joints.map((j, i) => <line key={i} x1={P(x0, y0, h * j)[0]} x2={P(x1, y0, h * j)[0]} y1={P(x0, y0, h * j)[1]} y2={P(x1, y0, h * j)[1]} stroke="#4a2c12" strokeOpacity={0.55} strokeWidth={0.9} />)}
        <polygon points={pts(sd)} fill={c.side} />
        <polygon points={pts(sd)} fill="#fff" filter={f("grain")} />
        {joints.map((j, i) => <line key={i} x1={P(x1, y0, h * j)[0]} y1={P(x1, y0, h * j)[1]} x2={P(x1, y1, h * j)[0]} y2={P(x1, y1, h * j)[1]} stroke="#3a210d" strokeOpacity={0.6} strokeWidth={0.9} />)}
        <polygon points={pts(sd)} fill="#000" opacity={0.08} />
        <polygon points={pts(tp)} fill={c.top} />
        <polygon points={pts(tp)} fill="#fff" filter={f("grain")} />
        {[fr, sd, tp].map((poly, i) => <polygon key={i} points={pts(poly)} fill="none" {...STROKE} />)}
        {d.porte && (() => {
          const [px, pw, ph] = d.porte;
          const door: Pt[] = [P(px, y0), P(px + pw, y0), P(px + pw, y0, ph), P(px, y0, ph)];
          const k = P(px + pw - 0.12, y0, ph * 0.45);
          return (
            <>
              <polygon points={pts(door)} fill="#000" opacity={0.18} />
              <polygon points={pts(door)} fill="none" stroke="#2a1608" strokeWidth={1} />
              <circle cx={k[0]} cy={k[1]} r={2.2} fill="#e8d9a8" stroke="#3a210d" strokeWidth={0.5} />
            </>
          );
        })()}
      </g>
    );
  };

  const panneau = (a: [number, number], b: [number, number], h: number, mur: number, cote: boolean, key: string): ReactNode => {
    const [x0, y0] = a, [x1, y1] = b;
    const L = Math.hypot(x1 - x0, y1 - y0);
    // Muret : face visible côté jardin, avec une tablette en béton sur le dessus quand il n'y a pas de palissade
    const ep = 0.2;
    const [mx0, my0, mx1, my1] = cote ? [x0 + ep, y0, x1 + ep, y1] : [x0, y0, x1, y1];
    const murFace: Pt[] = [P(mx0, my0), P(mx1, my1), P(mx1, my1, mur), P(mx0, my0, mur)];
    const murTop: Pt[] = [P(x0, y0, mur), P(x0 + ep, y0, mur), P(x1 + ep, y1, mur), P(x1, y1, mur)];
    const face: Pt[] = [P(x0, y0, mur), P(x1, y1, mur), P(x1, y1, mur + h), P(x0, y0, mur + h)];
    return (
      <g key={key}>
        {mur > 0 && (
          <>
            <polygon points={pts(murFace)} fill={f(cote ? "murCote" : "mur")} />
            <polygon points={pts(murFace)} fill="#fff" filter={f("dalle")} opacity={0.5} />
            {Array.from({ length: Math.round(L / 0.5) - 1 }, (_, i) => {
              const t = ((i + 1) * 0.5) / L, x = mx0 + (mx1 - mx0) * t, y = my0 + (my1 - my0) * t;
              return <line key={i} x1={P(x, y)[0]} y1={P(x, y)[1]} x2={P(x, y, mur)[0]} y2={P(x, y, mur)[1]} stroke="#6f685a" strokeOpacity={0.3} strokeWidth={0.6} />;
            })}
            <polygon points={pts(murFace)} fill="none" stroke="#6f685a" strokeOpacity={0.7} strokeWidth={0.8} strokeLinejoin="round" />
            {cote && h === 0 && (
              <>
                <polygon points={pts(murTop)} fill="#d9d2c2" />
                <polygon points={pts(murTop)} fill="none" stroke="#6f685a" strokeOpacity={0.7} strokeWidth={0.8} strokeLinejoin="round" />
              </>
            )}
          </>
        )}
        {h > 0 && (
          <>
            <polygon points={pts(face)} fill={f(cote ? "clotCote" : "clot")} />
            <polygon points={pts(face)} fill="#fff" filter={f("grainV")} />
            {Array.from({ length: Math.round(L / 0.14) - 1 }, (_, i) => {
              const t = ((i + 1) * 0.14) / L, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
              return <line key={i} x1={P(x, y, mur)[0]} y1={P(x, y, mur)[1]} x2={P(x, y, mur + h)[0]} y2={P(x, y, mur + h)[1]} stroke="#4a2c12" strokeOpacity={0.35} strokeWidth={0.6} />;
            })}
            {[0.35, h - 0.35].map((z) => <line key={z} x1={P(x0, y0, mur + z)[0]} y1={P(x0, y0, mur + z)[1]} x2={P(x1, y1, mur + z)[0]} y2={P(x1, y1, mur + z)[1]} stroke="#3a210d" strokeOpacity={0.5} strokeWidth={2.2} />)}
            <polygon points={pts(face)} fill="none" {...STROKE} />
            {[[x0, y0], [x1, y1]].map(([x, y], i) => <line key={i} x1={P(x, y, mur)[0]} y1={P(x, y, mur)[1]} x2={P(x, y, mur + h + 0.1)[0]} y2={P(x, y, mur + h + 0.1)[1]} stroke="#6b4423" strokeWidth={5} />)}
          </>
        )}
      </g>
    );
  };

  // Terrasse
  const terr: Pt[] = Array.from({ length: 31 }, (_, i) => {
    const t = i / 30, x = scene.terrasse.x0 + t * (XT - scene.terrasse.x0);
    return P(x, scene.terrasse.profondeur(t));
  });
  const terrasse: Pt[] = [P(scene.terrasse.x0, 0), ...terr, P(XT, 0)];
  const allee: Pt[] | null = scene.allee ? [P(scene.allee.x0, 0), P(scene.allee.x1, 0), P(scene.allee.x1, scene.allee.y1), P(scene.allee.x0, scene.allee.y1)] : null;
  const sol: Pt[] = scene.polygone.map(([x, y]) => P(x, y));

  // Éléments dessinés du plus lointain au plus proche (ordonnée du bord avant décroissante)
  type Item = { key: string; y: number; x: number; node: ReactNode };
  const items: Item[] = [];
  const etiquettes: Etiquette[] = [];
  for (const [i, d] of scene.decor.entries()) {
    if (d.type === "cabanon") items.push({ key: `d${i}`, y: d.y0, x: d.x0, node: boite(d, `d${i}`) });
    else {
      const [bx, by] = P(d.x, d.y);
      items.push({
        key: `d${i}`, y: d.y, x: d.x,
        node: <Plante3D key={`d${i}`} type="arbre" x={bx} y={by} hcm={d.h * 100} esp={null} fruit="#c8102e" s={S / 100} id={7} uid={uid} ombreRamure />,
      });
    }
  }
  for (const c of carres) {
    const e = empreinte(c.longueur_cm, c.largeur_cm, c.rot);
    const [l, w] = c.rot % 180 === 90 ? [c.largeur_cm, c.longueur_cm] : [c.longueur_cm, c.largeur_cm];
    // Rotation horaire vue du dessus, par quarts de tour : (x, y) → (1 − y, x) → (1 − x, 1 − y) → (y, 1 − x)
    const plants = c.rot === 90 ? c.plants.map((p) => ({ ...p, x: 1 - p.y, y: p.x }))
      : c.rot === 180 ? c.plants.map((p) => ({ ...p, x: 1 - p.x, y: 1 - p.y }))
      : c.rot === 270 ? c.plants.map((p) => ({ ...p, x: p.y, y: 1 - p.x }))
      : c.plants;
    const g = l && w ? geomCarre(l, w, c.hauteur_cm, c.pieds, plants, S / 100, KX, KY) : null;
    const [ax, ay] = P(c.x, c.y);
    const cx = ax + (e.w * S) / 2;
    const legende = [c.sol ? `💧 ${c.sol}` : null, c.lumiere ? `☀️ ${c.lumiere}` : null].filter(Boolean).join("  ·  ");
    const lw = Math.max(c.nom.length * 7.2, legende.length * 6.2) + 16;
    const lh = legende ? 34 : 20;
    // Emprise du carré à l'écran (plants compris)
    const corps: Box = g ? { x0: ax - g.x0, y0: ay - g.yg, x1: ax - g.x0 + g.W, y1: ay } : { x0: ax, y0: ay - 20, x1: ax + e.w * S, y1: ay };
    etiquettes.push({ c, cx, ay, lw, lh, legende, corps });
    items.push({
      key: `c${c.id}`, y: c.y, x: c.x,
      node: (
        <g key={`c${c.id}`}>
          {g && (
            <CarreGraphic longueur={l} largeur={w} hauteur={c.hauteur_cm} pieds={c.pieds} plants={plants} px={S / 100} cotes={false} sceneSol kx={KX} ky={KY}
              svgProps={{ x: ax - g.x0, y: ay - g.yg, width: g.W, height: g.H, overflow: "visible" }} />
          )}
        </g>
      ),
    });
  }
  // Étiquettes : sous le carré si la place est libre, sinon décalées (plus bas, de côté, puis au-dessus) pour ne rien recouvrir
  const obstacles: Box[] = [];
  for (const d of scene.decor) if (d.type === "cabanon") obstacles.push({ x0: P(d.x0, d.y0)[0], y0: P(d.x0, d.y1, d.h)[1], x1: P(d.x1, d.y1)[0], y1: P(d.x0, d.y0)[1] });
  const places: { e: Etiquette; box: Box; decale: boolean }[] = [];
  for (const e of [...etiquettes].sort((a, b) => b.ay - a.ay)) {
    const autres = etiquettes.filter((o) => o !== e).map((o) => o.corps);
    const candidats: [number, number][] = [];
    for (let k = 0; k < 8; k++) for (const dx of [0, -0.6, 0.6, -1.2, 1.2]) candidats.push([dx * e.lw, 8 + k * (e.lh + 4)]);
    for (let k = 1; k < 4; k++) candidats.push([0, e.corps.y0 - e.ay - k * (e.lh + 4)]);
    const libre = (b: Box) => b.x0 >= 0 && b.x1 <= vw && b.y0 >= 0 && b.y1 <= vh && ![...autres, ...obstacles, ...places.map((p) => p.box)].some((o) => croise(b, o));
    let choix: Box | null = null, decale = false;
    for (const [dx, dy] of candidats) {
      const b: Box = { x0: e.cx + dx - e.lw / 2, y0: e.ay + dy, x1: e.cx + dx + e.lw / 2, y1: e.ay + dy + e.lh };
      if (libre(b)) { choix = b; decale = dx !== 0 || dy !== 8; break; }
    }
    choix ??= { x0: e.cx - e.lw / 2, y0: e.ay + 8, x1: e.cx + e.lw / 2, y1: e.ay + 8 + e.lh };
    places.push({ e, box: choix, decale });
  }
  items.sort((a, b) => b.y - a.y || a.x - b.x);

  return (
    // Scène statique mais lourde (filtres de bruit, flous) : calque GPU dédié (rastérisé une seule fois, le scroll ne fait que le déplacer)
    // et `content-visibility` pour ne rien peindre tant que la scène est hors écran.
    <div className={className} style={{ contentVisibility: "auto", containIntrinsicSize: `auto ${vw.toFixed(0)}px ${vh}px` }}>
    <svg viewBox={`0 0 ${vw.toFixed(0)} ${vh}`} className="block w-full" style={{ transform: "translateZ(0)", willChange: "transform" }} role="img" aria-label={`Plan isométrique de la zone ${scene.nom}`}>
      <defs>
        <filter id={`grain${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.55" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.18  0 0 0 0 0.09  0 0 0 0 0.03  1.5 0 0 0 -0.4" result="c" />
          <feComposite in="c" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`grainV${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55 0.012" numOctaves="2" seed="3" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.18  0 0 0 0 0.09  0 0 0 0 0.03  1.5 0 0 0 -0.4" result="c" />
          <feComposite in="c" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`herbe${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.35 0.5" numOctaves="2" seed="4" result="n" />
          <feColorMatrix in="n" type="matrix" values="0.3 0 0 0 0.06  0.55 0 0 0 0.2  0.2 0 0 0 0.04  0 0 0 0 1" result="c" />
          <feComposite in="c" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`dalle${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="9" result="n" />
          <feColorMatrix in="n" type="matrix" values="0.25 0 0 0 0.55  0.25 0 0 0 0.52  0.22 0 0 0 0.47  0 0 0 0 1" result="c" />
          <feComposite in="c" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`flou${uid}`} x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="4" /></filter>
        <linearGradient id={`bois${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9a566" /><stop offset="1" stopColor="#b97f45" /></linearGradient>
        <linearGradient id={`boisCote${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a8703a" /><stop offset="1" stopColor="#80522a" /></linearGradient>
        <linearGradient id={`dessus${uid}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#e6b97b" /><stop offset="1" stopColor="#c58d52" /></linearGradient>
        <linearGradient id={`bleu${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f7f9e" /><stop offset="1" stopColor="#2d6682" /></linearGradient>
        <linearGradient id={`bleuCote${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2d6682" /><stop offset="1" stopColor="#204c62" /></linearGradient>
        <linearGradient id={`bleuDessus${uid}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#5a97b4" /><stop offset="1" stopColor="#3f7f9e" /></linearGradient>
        <linearGradient id={`mur${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfc8bb" /><stop offset="1" stopColor="#b3ab9c" /></linearGradient>
        <linearGradient id={`murCote${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b9b1a2" /><stop offset="1" stopColor="#9d9585" /></linearGradient>
        <linearGradient id={`clot${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cf9a5c" /><stop offset="1" stopColor="#a97440" /></linearGradient>
        <linearGradient id={`clotCote${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a8703a" /><stop offset="1" stopColor="#8a5a30" /></linearGradient>
        <radialGradient id={`leafL${uid}`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#8ed45a" /><stop offset="1" stopColor="#3f8f2e" /></radialGradient>
        <radialGradient id={`leafD${uid}`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#58a83c" /><stop offset="1" stopColor="#2a6a22" /></radialGradient>
        <linearGradient id={`trunk${uid}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a5d36" /><stop offset="1" stopColor="#4e331c" /></linearGradient>
      </defs>

      {/* Sol et terrasse */}
      <polygon points={pts(sol)} fill="#6aa84f" />
      <polygon points={pts(sol)} fill="#fff" filter={f("herbe")} opacity={0.55} />
      <polygon points={pts(sol)} fill="none" stroke="#2f5b22" strokeOpacity={0.5} />
      {allee && (
        <>
          <polygon points={pts(allee)} fill="#c9c0ae" />
          <polygon points={pts(allee)} fill="#fff" filter={f("dalle")} opacity={0.8} />
          <polygon points={pts(allee)} fill="none" stroke="#7d7566" strokeWidth={1.1} />
          {Array.from({ length: Math.ceil(scene.allee!.y1) - 1 }, (_, i) => (
            <line key={i} x1={P(scene.allee!.x0, i + 1)[0]} y1={P(scene.allee!.x0, i + 1)[1]} x2={P(scene.allee!.x1, i + 1)[0]} y2={P(scene.allee!.x1, i + 1)[1]} stroke="#7d7566" strokeOpacity={0.35} strokeWidth={0.7} />
          ))}
        </>
      )}
      <polygon points={pts(terrasse)} fill="#c9c0ae" />
      <polygon points={pts(terrasse)} fill="#fff" filter={f("dalle")} opacity={0.8} />
      <polygon points={pts(terrasse)} fill="none" stroke="#7d7566" strokeWidth={1.1} />
      {Array.from({ length: 20 }, (_, i) => {
        const x = scene.terrasse.x0 + (i + 1) * 0.6;
        if (x >= XT) return null;
        const t = (x - scene.terrasse.x0) / (XT - scene.terrasse.x0);
        return <line key={i} x1={P(x, 0)[0]} y1={P(x, 0)[1]} x2={P(x, scene.terrasse.profondeur(t))[0]} y2={P(x, scene.terrasse.profondeur(t))[1]} stroke="#7d7566" strokeOpacity={0.35} strokeWidth={0.7} />;
      })}

      {/* Clôtures du fond (ouest vu de l'intérieur, nord) ; le côté est reste ouvert */}
      {scene.clotures.map((c, i) => panneau(c.a, c.b, c.h, c.mur ?? 0, c.a[0] === c.b[0], `cl${i}`))}

      {items.map((it) => it.node)}

      {/* Étiquettes des carrés, au-dessus de tout */}
      {places.map(({ e, box, decale }) => (
        <g key={`e${e.c.id}`}>
          {decale && <line x1={e.cx} y1={e.ay} x2={(box.x0 + box.x1) / 2} y2={box.y0 < e.ay ? box.y1 : box.y0} stroke="#000" strokeOpacity={0.35} strokeWidth={1} strokeDasharray="3 2" />}
          <rect x={box.x0} y={box.y0} width={e.lw} height={e.lh} rx={8} fill="#fff" fillOpacity={0.92} stroke="#000" strokeOpacity={0.15} />
          <text x={(box.x0 + box.x1) / 2} y={box.y0 + 14} textAnchor="middle" fontSize={12} fontWeight={600} fill="#1f2937">{e.c.nom}</text>
          {e.legende && <text x={(box.x0 + box.x1) / 2} y={box.y0 + 28} textAnchor="middle" fontSize={11} fill="#374151">{e.legende}</text>}
        </g>
      ))}
    </svg>
    </div>
  );
}
