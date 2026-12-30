import Link from "next/link";
import { arroser } from "@/app/actions/garden";
import AutoRefresh from "@/components/AutoRefresh";
import { Gauge, Sparkline } from "@/components/Charts";
import Icon, { COULEURS_TYPE, ICONE_METRIQUE, PlantIcon } from "@/components/Icons";
import MiniCarre from "@/components/MiniCarre";
import { plantsParCarre } from "@/lib/carre-plants";
import { typeDuPlant, type PlantDessin } from "@/lib/carres";
import { recentSeries } from "@/lib/history";
import { METRICS, STATUTS } from "@/lib/metrics";
import { rappelIcone, rappelsDuPlant } from "@/lib/rappels";
import { ageJours, ilYa, listCarres, listPlants, listZones, plantStatus, type Carre, type Plant, type PlantRow, type PlantStatus } from "@/lib/queries";

export const dynamic = "force-dynamic";

const DOT = { ok: "bg-green-500", bas: "bg-amber-500", haut: "bg-red-500", inconnu: "bg-gray-400" } as const;
const FILTRES = { tout: "Tout", surveiller: "À surveiller", arroser: "À arroser" } as const;
type Filtre = keyof typeof FILTRES;
const NON_AFFECTES = "Non affectés"; // groupe affiché en bas de page

type Item = { p: PlantRow; s: PlantStatus; surveiller: boolean };

/** Barre segmentée de santé : OK (vert), à surveiller (orange), à arroser (bleu). */
function BarreSante({ ok, surveiller, arroser, className = "" }: { ok: number; surveiller: number; arroser: number; className?: string }) {
  const total = ok + surveiller + arroser || 1;
  return (
    <div className={`flex overflow-hidden rounded-full ${className}`} role="img" aria-label={`${ok} OK, ${surveiller} à surveiller, ${arroser} à arroser`}>
      <div className="bg-green-400" style={{ width: `${(ok / total) * 100}%` }} />
      <div className="bg-amber-400" style={{ width: `${(surveiller / total) * 100}%` }} />
      <div className="bg-sky-300" style={{ width: `${(arroser / total) * 100}%` }} />
    </div>
  );
}

type Plan = { carres: Map<number, Carre>; dessins: Map<number, PlantDessin[]> };

function Vignette({ p, s, plan }: { p: PlantRow; s: PlantStatus; plan: Plan }) {
  const carre = p.carre_id !== null ? plan.carres.get(p.carre_id) : undefined;
  const dessin = p.carre_id !== null ? plan.dessins.get(p.carre_id) : undefined;
  const age = ageJours(p.date_plantation);
  const sol = s.mesures.find((m) => m.metrique === "hum_sol");
  const temp = s.mesures.find((m) => m.metrique === "temp_air");
  const autres = s.mesures.filter((m) => m.metrique !== "hum_sol" && m.metrique !== "temp_air");
  const spark = (temp ?? sol) ? recentSeries(p as Plant).find((x) => x.metrique === (temp ? "temp_air" : "hum_sol")) : undefined;
  const dernier = s.dernierArrosage ? ageJours(s.dernierArrosage) : null;

  const type = typeDuPlant(p);
  const [c1, c2] = COULEURS_TYPE[type];
  return (
    <div className="sachet flex flex-col">
      <Link href={`/plants/${p.id}`} className="absolute inset-0 z-[5]" aria-label={`Ouvrir ${p.nom}`} />
      {s.aArroser && <span className="ruban">À ARROSER</span>}
      <div className="sachet-tete" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
        <b className="truncate pr-6">{[p.zone_nom, p.carre_nom].filter(Boolean).join(" · ") || "Sans carré"}</b>
        <span className={`mt-0.5 h-3 w-3 shrink-0 rounded-full border-2 border-white/80 ${DOT[s.pire]}`} title={s.mesures.length ? "État selon l'humidité du sol" : "Pas de capteur associé"} />
        {/* Mini-plan du carré, dans le coin bas-gauche du bandeau : loin du texte et du médaillon */}
        {carre && dessin && (
          <div className="absolute bottom-3.5 left-3.5">
            <MiniCarre plantId={p.id} nomPlant={p.nom} nomCarre={p.carre_nom} longueurCm={carre.longueur_cm} largeurCm={carre.largeur_cm} plants={dessin} />
          </div>
        )}
      </div>
      {/* Médaillon : photo du plant, sinon son dessin */}
      <div className="sachet-rond pointer-events-none">
        {p.photo ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={p.photo} alt="" className="h-full w-full object-cover" />
        ) : (
          <PlantIcon type={type} className="h-14 w-14" />
        )}
      </div>
      <div className="flex flex-col gap-2 px-5 pb-4 pt-12">
        <div className="text-center">
          <div className="truncate font-serif text-xl font-semibold">{p.nom}{p.quantite > 1 && <span className="ml-1 text-sm font-normal text-muted">× {p.quantite}</span>}</div>
          <div className="truncate text-xs italic text-muted">
            {p.variete ? `${p.variete} · ` : ""}{STATUTS[p.statut as keyof typeof STATUTS] ?? p.statut}{age !== null && ` · ${age} j`}
          </div>
        </div>

      {s.mesures.length === 0 ? (
        <div className="text-xs text-muted">Pas de capteur associé</div>
      ) : (
        <>
          {sol && (
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="inline-flex items-center gap-1"><Icon name={ICONE_METRIQUE.hum_sol} className="h-4 w-4" /> Sol</span>
                <span className={sol.etat === "bas" ? "font-semibold text-amber-600" : sol.etat === "haut" ? "font-semibold text-red-600" : ""}>
                  {sol.valeur ?? "—"} {METRICS.hum_sol.unite}
                </span>
              </div>
              <Gauge value={sol.valeur} min={p.hum_sol_min} max={p.hum_sol_max} />
            </div>
          )}
          {temp && (
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-1"><Icon name={ICONE_METRIQUE.temp_air} className="h-4 w-4" /> {temp.valeur ?? "—"} {METRICS.temp_air.unite}</span>
              {spark && <Sparkline points={spark.points} />}
            </div>
          )}
          {autres.length > 0 && (
            <div className="flex flex-wrap gap-x-3 text-xs text-muted">
              {autres.map((m) => (
                <span key={m.metrique} title={METRICS[m.metrique].label} className="inline-flex items-center gap-1"><Icon name={ICONE_METRIQUE[m.metrique]} className="h-4 w-4" /> {m.valeur ?? "—"} {METRICS[m.metrique].unite}</span>
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-center gap-1.5 pt-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1"><Icon name="goutte" className="h-4 w-4" /> {dernier === null ? "jamais arrosé" : dernier === 0 ? "arrosé aujourd'hui" : `arrosé il y a ${dernier} j`}</span>
        {s.batterieBasse && <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-red-700" title={`Batterie ${s.batterie} %`}>🔋 faible</span>}
        {s.perime && s.mesures.length > 0 && (
          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-amber-800" title={`Dernière mesure ${ilYa(Math.max(...s.mesures.map((m) => m.ts ?? 0)) || null)}`}>⏱ donnée ancienne</span>
        )}
      </div>
      <form action={arroser} className="relative z-10">
        <input type="hidden" name="plant_id" value={p.id} />
        <button className="btn-secondary w-full gap-1.5 py-1 text-xs"><Icon name="arrosoir" className="h-4 w-4" /> J&apos;ai arrosé</button>
      </form>
      </div>
    </div>
  );
}

export default async function HomePage({ searchParams }: PageProps<"/plants">) {
  const sp = await searchParams;
  const filtre: Filtre = typeof sp.f === "string" && sp.f in FILTRES ? (sp.f as Filtre) : "tout";
  const plants = listPlants();
  const listeCarres = listCarres();
  const plan: Plan = { carres: new Map(listeCarres.map((c) => [c.id, c])), dessins: plantsParCarre(listeCarres, true) };

  if (plants.length === 0) {
    return (
      <div className="mx-auto max-w-lg space-y-4 pt-16 text-center">
        <div className="text-5xl">🌱</div>
        <h1 className="text-2xl font-semibold">Votre potager est vide</h1>
        <p className="text-sm text-muted">Créez une zone et un carré, puis ajoutez votre premier plant.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/zones" className="btn-secondary">📍 Créer une zone</Link>
          <Link href="/plants/new" className="btn">➕ Nouveau plant</Link>
        </div>
      </div>
    );
  }

  const items: Item[] = plants.map((p) => {
    const s = plantStatus(p);
    return { p, s, surveiller: s.solHorsPlage || (s.perime && s.mesures.length > 0) };
  });
  const counts: Record<Filtre, number> = {
    tout: items.length,
    surveiller: items.filter((i) => i.surveiller).length,
    arroser: items.filter((i) => i.s.aArroser).length,
  };
  const rappels = items
    .flatMap(({ p, s }) => rappelsDuPlant(p, s))
    .sort((a, b) => b.urgence - a.urgence || a.nom.localeCompare(b.nom));
  const shown = items.filter((i) => (filtre === "surveiller" ? i.surveiller : filtre === "arroser" ? i.s.aArroser : true));

  const couleursZones = new Map(listZones().map((z) => [z.nom, z.couleur]));

  // Regroupement Zone > Carré
  const groups = new Map<string, Map<string, Item[]>>();
  for (const it of shown) {
    const z = it.p.zone_nom ?? NON_AFFECTES;
    const c = it.p.carre_nom ?? "—";
    if (!groups.has(z)) groups.set(z, new Map());
    const cm = groups.get(z)!;
    if (!cm.has(c)) cm.set(c, []);
    cm.get(c)!.push(it);
  }

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={30} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">🌱 Plants</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/plants/hauteurs" className="btn-secondary py-1 text-sm">📏 Saisie des hauteurs</Link>
          {(Object.keys(FILTRES) as Filtre[]).map((k) => (
            <Link
              key={k}
              href={k === "tout" ? "/plants" : `/plants?f=${k}`}
              className={`rounded-full border px-3 py-1 text-sm ${filtre === k ? "border-green-700 bg-green-700 text-white" : "border-border bg-card hover:bg-black/5 dark:hover:bg-white/5"}`}
            >
              {FILTRES[k]} <span className="opacity-70">{counts[k]}</span>
            </Link>
          ))}
        </div>
      </div>

      {filtre === "tout" && rappels.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">📋 À faire <span className="font-normal text-muted">· {rappels.length}</span></h2>
          <ul className="divide-y divide-border text-sm">
            {rappels.map((r, i) => (
              <li key={`${r.plant_id}-${r.type}-${i}`}>
                <Link href={`/plants/${r.plant_id}`} className="flex flex-wrap items-center gap-x-2 py-1.5 hover:underline">
                  <span>{rappelIcone(r.type)}</span>
                  <span className="font-medium">{r.nom}</span>
                  <span className="text-muted">· {r.message}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {shown.length === 0 && (
        <p className="card text-sm text-muted">
          {filtre === "arroser" ? "Aucun plant n'a soif pour l'instant 🎉" : "Rien à surveiller pour l'instant 🎉"}
        </p>
      )}

      {[...groups].sort(([a], [b]) => Number(a === NON_AFFECTES) - Number(b === NON_AFFECTES)).map(([zone, carres]) => {
        const tous = [...carres.values()].flat();
        const nbSurveiller = tous.filter((i) => i.surveiller).length;
        const nbArroser = tous.filter((i) => !i.surveiller && i.s.aArroser).length;
        const nbOk = tous.length - nbSurveiller - nbArroser;
        const couleur = couleursZones.get(zone) ?? "#6b7280";
        return (
          <details key={zone} open className="group space-y-4">
            {/* Bandeau de zone : dégradé à la couleur de la zone, chiffres clés et barre de santé, clic pour replier */}
            <summary
              className="cursor-pointer list-none overflow-hidden rounded-2xl p-4 text-white shadow-md [&::-webkit-details-marker]:hidden"
              style={{ background: `linear-gradient(135deg, ${couleur}, color-mix(in srgb, ${couleur} 55%, #000))` }}
            >
              <div className="flex flex-wrap items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/90 text-3xl shadow-inner">📍</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-2xl font-bold drop-shadow-sm">{zone}</div>
                  <div className="text-sm text-white/85">{carres.size} carré(s) · {tous.length} plant(s)</div>
                </div>
                <div className="flex gap-2 text-center">
                  <div className="min-w-14 rounded-xl bg-white/20 px-3 py-1.5"><div className="text-xl font-bold leading-tight">{nbOk}</div><div className="text-[11px]">✅ OK</div></div>
                  <div className="min-w-14 rounded-xl bg-white/20 px-3 py-1.5"><div className="text-xl font-bold leading-tight">{nbSurveiller}</div><div className="text-[11px]">⚠️ surveiller</div></div>
                  <div className="min-w-14 rounded-xl bg-white/20 px-3 py-1.5"><div className="text-xl font-bold leading-tight">{nbArroser}</div><div className="text-[11px]">💧 arroser</div></div>
                </div>
                <span className="text-xl transition-transform group-open:rotate-180" aria-hidden>▾</span>
              </div>
              <BarreSante ok={nbOk} surveiller={nbSurveiller} arroser={nbArroser} className="mt-3 h-2.5 bg-white/25" />
            </summary>
            <div className="space-y-5">
              {[...carres].map(([carre, its]) => {
                const nbS = its.filter((i) => i.surveiller).length;
                const nbA = its.filter((i) => !i.surveiller && i.s.aArroser).length;
                const info = its[0].p.carre_id !== null ? plan.carres.get(its[0].p.carre_id) : undefined;
                return (
                  <section key={carre} className="overflow-hidden rounded-xl border-2 bg-card shadow-sm" style={{ borderColor: `color-mix(in srgb, ${couleur} 55%, transparent)` }}>
                    {/* En-tête du carré */}
                    <div className="flex flex-wrap items-center gap-3 px-4 py-3" style={{ background: `color-mix(in srgb, ${couleur} 16%, transparent)` }}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-xl text-white shadow" style={{ background: couleur }}>🟩</span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-lg font-semibold">{carre}</h3>
                        <div className="text-xs text-muted">
                          {its.length} plant(s){info?.dimensions ? ` · ${info.dimensions}` : ""}{info?.exposition ? ` · ${info.exposition}` : ""}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {nbS > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">⚠️ {nbS}</span>}
                        {nbA > 0 && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-blue-800">💧 {nbA}</span>}
                        {nbS === 0 && nbA === 0 && <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-800">✅ tout va bien</span>}
                      </div>
                    </div>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-6 p-4 pt-6">
                      {its.map(({ p, s }) => <Vignette key={p.id} p={p} s={s} plan={plan} />)}
                    </div>
                  </section>
                );
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}
