"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { saveSceneCarres } from "@/app/actions/scene";
import { dansTerrain, empreinte, enCollision, getScene, largeurScene, largeurTotale, type Rect } from "@/lib/plans";

export type CarreEditable = { id: number; nom: string; longueur_cm: number | null; largeur_cm: number | null; x: number | null; y: number | null; rot: number };

const PAS = 0.05; // aimantation (m)
const snap = (v: number) => Math.round(v / PAS) * PAS;

/** Mini éditeur en vue du dessus : on glisse les carrés de la zone sur le plan du terrain. */
export default function ZoneSceneEditor({ zoneId, zoneNom, sceneId, carres }: { zoneId: number; zoneNom: string; sceneId: string; carres: CarreEditable[] }) {
  const scene = getScene(sceneId)!;
  const LARG = largeurScene(scene);
  const YL = scene.polygone[3][1];
  const [items, setItems] = useState(carres);
  const [sel, setSel] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);

  const rect = (c: CarreEditable): Rect | null => {
    if (c.x === null || c.y === null) return null;
    const e = empreinte(c.longueur_cm, c.largeur_cm, c.rot);
    return { x: c.x, y: c.y, w: e.w, d: e.d };
  };
  const autres = (id: number) => items.filter((c) => c.id !== id).map(rect).filter((r): r is Rect => r !== null);
  const valide = (c: CarreEditable) => {
    const r = rect(c);
    return r !== null && dansTerrain(scene, r) && !enCollision(scene, r, autres(c.id));
  };
  const maj = (id: number, p: Partial<CarreEditable>) => setItems((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c)));

  const pointer = (e: React.PointerEvent) => {
    const el = svg.current!;
    const pt = el.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = pt.matrixTransform(el.getScreenCTM()!.inverse());
    return { x: m.x, y: YL - m.y }; // repère du terrain (y vers le fond)
  };
  const debut = (e: React.PointerEvent, c: CarreEditable) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointer(e);
    drag.current = { id: c.id, dx: p.x - (c.x ?? 0), dy: p.y - (c.y ?? 0) };
    setSel(c.id);
    setMsg(null);
  };
  const bouge = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = pointer(e);
    maj(d.id, { x: snap(p.x - d.dx), y: snap(p.y - d.dy) });
  };

  const placer = (c: CarreEditable) => {
    // premier emplacement libre, en balayant le terrain
    for (let y = 0; y <= YL; y += 0.1) for (let x = 0; x <= LARG; x += 0.1) {
      const e = empreinte(c.longueur_cm, c.largeur_cm, c.rot);
      const r = { x: snap(x), y: snap(y), w: e.w, d: e.d };
      if (dansTerrain(scene, r) && !enCollision(scene, r, autres(c.id))) { maj(c.id, { x: r.x, y: r.y }); setSel(c.id); return; }
    }
    setMsg({ ok: false, text: "Plus de place libre sur le terrain." });
  };
  const pivoter = (c: CarreEditable) => maj(c.id, { rot: (c.rot + 90) % 360 });
  const enregistrer = () =>
    start(async () => {
      const r = await saveSceneCarres(zoneId, JSON.stringify(items.map((c) => ({ id: c.id, x: c.x, y: c.y, rot: c.rot }))));
      setMsg({ ok: r.ok, text: r.message });
    });

  const selection = items.find((c) => c.id === sel) ?? null;
  const nonPlaces = items.filter((c) => c.x === null);
  const marge = 0.5;
  const sx = (x: number) => x, sy = (y: number) => YL - y;
  const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${sx(x).toFixed(3)},${sy(y).toFixed(3)}`).join(" ");
  const nTerr = 30;
  const XT = scene.terrasse.x1 ?? LARG, LT = largeurTotale(scene);
  const terrasse: [number, number][] = [[scene.terrasse.x0, 0], ...Array.from({ length: nTerr + 1 }, (_, i) => {
    const t = i / nTerr;
    return [scene.terrasse.x0 + t * (XT - scene.terrasse.x0), scene.terrasse.profondeur(t)] as [number, number];
  }), [XT, 0]];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-semibold">🗺️ Plan de la zone « {zoneNom} »</h1>
        <Link href="/zones" className="text-sm text-muted hover:underline">← Zones</Link>
      </div>
      <p className="text-sm text-muted">Vue du dessus (le fond du jardin est en haut, la maison en bas). Glissez les carrés pour les placer ; ils s&apos;alignent tous les 5 cm.</p>

      <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
        <div className="card p-2">
          <svg
            ref={svg}
            viewBox={`${-marge} ${-marge} ${LT + 2 * marge} ${YL + 2 * marge}`}
            className="w-full touch-none select-none"
            onPointerMove={bouge}
            onPointerUp={() => (drag.current = null)}
            onPointerLeave={() => (drag.current = null)}
            onPointerDown={(e) => e.target === e.currentTarget && setSel(null)}
          >
            <polygon points={poly(scene.polygone)} fill="#cfe8bd" stroke="#4d7a37" strokeWidth={0.04} />
            {scene.allee && <polygon points={poly([[scene.allee.x0, 0], [scene.allee.x1, 0], [scene.allee.x1, scene.allee.y1], [scene.allee.x0, scene.allee.y1]])} fill="#d9d2c2" stroke="#9b9382" strokeWidth={0.02} />}
            <polygon points={poly(terrasse)} fill="#d9d2c2" stroke="#9b9382" strokeWidth={0.02} />
            {/* grille d'un mètre */}
            {Array.from({ length: Math.ceil(LARG) }, (_, i) => <line key={`gx${i}`} x1={i + 1} x2={i + 1} y1={sy(0)} y2={sy(YL)} stroke="#000" strokeOpacity={0.06} strokeWidth={0.01} />)}
            {Array.from({ length: Math.ceil(YL) }, (_, i) => <line key={`gy${i}`} y1={sy(i + 1)} y2={sy(i + 1)} x1={0} x2={LARG} stroke="#000" strokeOpacity={0.06} strokeWidth={0.01} />)}
            {scene.clotures.map((c, i) => <line key={i} x1={sx(c.a[0])} y1={sy(c.a[1])} x2={sx(c.b[0])} y2={sy(c.b[1])} stroke={c.h > 0 ? "#8a5a30" : "#8d99a6"} strokeWidth={0.1} />)}
            {scene.decor.map((d, i) =>
              d.type === "cabanon" ? (
                <g key={i}>
                  <rect x={d.x0} y={sy(d.y1)} width={d.x1 - d.x0} height={d.y1 - d.y0} fill={d.style === "bleu" ? "#4b87a6" : "#b98348"} stroke="#3a210d" strokeWidth={0.02} />
                  <text x={(d.x0 + d.x1) / 2} y={sy((d.y0 + d.y1) / 2)} textAnchor="middle" dominantBaseline="middle" fontSize={0.22} fill="#fff">{d.nom}</text>
                </g>
              ) : (
                <g key={i}>
                  <circle cx={d.x} cy={sy(d.y)} r={d.rayon} fill="#58a83c" fillOpacity={0.35} stroke="#2a6a22" strokeWidth={0.02} strokeDasharray="0.08 0.06" />
                  <circle cx={d.x} cy={sy(d.y)} r={0.12} fill="#4e331c" />
                  <text x={d.x} y={sy(d.y) + d.rayon + 0.25} textAnchor="middle" fontSize={0.22} fill="#2a6a22">{d.nom}</text>
                </g>
              ),
            )}

            {items.map((c) => {
              const r = rect(c);
              if (!r) return null;
              const ok = valide(c);
              const choisi = c.id === sel;
              return (
                <g key={c.id} onPointerDown={(e) => debut(e, c)} className="cursor-grab active:cursor-grabbing">
                  <rect x={r.x} y={sy(r.y + r.d)} width={r.w} height={r.d} fill={ok ? "#8a5a30" : "#dc2626"} fillOpacity={0.85} stroke={choisi ? "#111" : ok ? "#3a210d" : "#7f1d1d"} strokeWidth={choisi ? 0.05 : 0.025} />
                  <rect x={r.x + 0.06} y={sy(r.y + r.d) + 0.06} width={Math.max(0, r.w - 0.12)} height={Math.max(0, r.d - 0.12)} fill="#5b3a1e" fillOpacity={0.9} pointerEvents="none" />
                  {/* Trait jaune : côté « fond » du carré tel que dessiné dans la synthèse (suit la rotation) */}
                  {(() => {
                    const i = 0.04, [x0, x1, yt, yb] = [r.x + i, r.x + r.w - i, sy(r.y + r.d) + i, sy(r.y) - i];
                    const [a, b, c2, d] = c.rot === 90 ? [x1, yt, x1, yb] : c.rot === 180 ? [x0, yb, x1, yb] : c.rot === 270 ? [x0, yt, x0, yb] : [x0, yt, x1, yt];
                    return <line x1={a} y1={b} x2={c2} y2={d} stroke="#facc15" strokeWidth={0.06} strokeLinecap="round" pointerEvents="none" />;
                  })()}
                  <text x={r.x + r.w / 2} y={sy(r.y + r.d / 2)} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(0.24, r.w / Math.max(4, c.nom.length) * 1.6)} fill="#fff" pointerEvents="none">{c.nom}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <aside className="space-y-3">
          <section className="card space-y-2">
            <h2 className="text-sm font-semibold">Carré sélectionné</h2>
            {selection && selection.x !== null ? (
              <div className="space-y-2 text-sm">
                <div className="font-medium">{selection.nom}</div>
                <div className="text-xs text-muted">
                  {selection.longueur_cm ?? 120} × {selection.largeur_cm ?? 120} cm · x {selection.x?.toFixed(2)} m · y {selection.y?.toFixed(2)} m
                </div>
                {!valide(selection) && <p className="text-xs text-red-600">Hors du terrain ou en collision.</p>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary" onClick={() => pivoter(selection)}>↻ Pivoter de 90° (sens horaire)</button>
                  <button type="button" className="btn-secondary" onClick={() => { maj(selection.id, { x: null, y: null, rot: 0 }); setSel(null); }}>Retirer du plan</button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted">Cliquez sur un carré du plan.</p>
            )}
          </section>

          <section className="card space-y-2">
            <h2 className="text-sm font-semibold">À placer <span className="font-normal text-muted">· {nonPlaces.length}</span></h2>
            {nonPlaces.length === 0 ? (
              <p className="text-xs text-muted">Tous les carrés de la zone sont placés.</p>
            ) : (
              <ul className="space-y-1.5">
                {nonPlaces.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{c.nom} <span className="text-xs text-muted">{c.longueur_cm ?? 120} × {c.largeur_cm ?? 120}</span></span>
                    <button type="button" className="btn-secondary px-2 py-1 text-xs" onClick={() => placer(c)}>Placer</button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <button type="button" className="btn w-full" onClick={enregistrer} disabled={pending}>{pending ? "Enregistrement…" : "💾 Enregistrer le plan"}</button>
          {msg && <p className={`text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>{msg.text}</p>}
        </aside>
      </div>
    </div>
  );
}
