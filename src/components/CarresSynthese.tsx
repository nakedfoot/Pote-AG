import Link from "next/link";
import CarreGraphic from "@/components/CarreGraphic";
import { plantsParCarre } from "@/lib/carre-plants";
import ZoneScene, { type CarrePlace } from "@/components/ZoneScene";
import { getScene } from "@/lib/plans";
import { METRICS, type Etat } from "@/lib/metrics";
import { dliAujourdhui, listCarres, listPlants, listZones, plantMesures } from "@/lib/queries";

const COULEUR = { ok: "text-green-700 dark:text-green-400", bas: "text-amber-600 dark:text-amber-400", haut: "text-red-600 dark:text-red-400", inconnu: "" } as const;
const arrondi = (v: number) => Math.round(v * 10) / 10;

type Releve = { valeur: number | null; etat: Etat };

/** Humidité du sol d'un carré : capteur le plus sec parmi ceux de ses plants. Lumière : intégrale du jour du premier capteur de luminosité. */
function releves(plants: ReturnType<typeof listPlants>): { sol: Releve; lumiere: Releve } {
  let sol: Releve = { valeur: null, etat: "inconnu" };
  let lumiere: Releve = { valeur: null, etat: "inconnu" };
  for (const p of plants) {
    for (const m of plantMesures(p)) {
      if (m.metrique === "hum_sol" && m.valeur !== null && (sol.valeur === null || m.valeur < sol.valeur)) sol = { valeur: m.valeur, etat: m.etat };
    }
    const d = dliAujourdhui(p);
    if (d.valeur !== null && (lumiere.valeur === null || d.valeur > lumiere.valeur)) lumiere = { valeur: d.valeur, etat: d.etat };
  }
  return { sol, lumiere };
}

export default function CarresSynthese() {
  const carres = listCarres();
  if (carres.length === 0) return null;
  const plants = listPlants().filter((p) => p.carre_id !== null && p.statut !== "termine");
  const dessins = plantsParCarre(carres, true);

  const zones = listZones();
  const arrondi1 = (v: number) => String(Math.round(v * 10) / 10);

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">🟩 Carrés <span className="font-normal text-muted">· {carres.length}</span></h2>
      {zones.map((z) => {
        const liste = carres.filter((c) => c.zone_id === z.id);
        if (liste.length === 0) return null;
        const scene = getScene(z.scene);
        // Avec un plan : les carrés placés sont dessinés dans la scène, les autres restent en vignettes
        const places = scene ? liste.filter((c) => c.scene_x !== null && c.scene_y !== null) : [];
        const vignettes = liste.filter((c) => !places.includes(c));
        const scenePlaces: CarrePlace[] = places.map((c) => {
          const r = releves(plants.filter((p) => p.carre_id === c.id));
          return {
            id: c.id, nom: c.nom, longueur_cm: c.longueur_cm, largeur_cm: c.largeur_cm, hauteur_cm: c.hauteur_cm, pieds: c.pieds === 1,
            plants: dessins.get(c.id) ?? [], x: c.scene_x as number, y: c.scene_y as number, rot: c.scene_rot,
            sol: r.sol.valeur !== null ? `${arrondi1(r.sol.valeur)} %` : null, lumiere: r.lumiere.valeur !== null ? `${r.lumiere.valeur} mol/m²` : null,
          };
        });
        return (
          <div key={z.id} className="space-y-2">
            <h3 className="text-sm font-semibold text-muted">
              📍 {z.nom}
              {scene && <Link href={`/zones/${z.id}/plan`} className="ml-2 font-normal hover:underline">Modifier le plan →</Link>}
            </h3>
            {scene && (
              <div className="card p-2">
                <ZoneScene scene={scene} carres={scenePlaces} />
              </div>
            )}
            {vignettes.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-4">
                {vignettes.map((c) => {
                  const { sol, lumiere } = releves(plants.filter((p) => p.carre_id === c.id));
                  return (
                    <article key={c.id} className="card flex flex-col gap-2">
                      <h4 className="truncate font-semibold leading-tight">{c.nom}</h4>
                      <CarreGraphic longueur={c.longueur_cm} largeur={c.largeur_cm} hauteur={c.hauteur_cm} pieds={c.pieds === 1} plants={dessins.get(c.id)} />
                      <dl className="grid grid-cols-2 gap-2 text-center text-sm">
                        <div className="rounded-lg bg-black/[0.03] p-2 dark:bg-white/5" title="Capteur d'humidité du sol le plus sec du carré">
                          <dt className="text-xs text-muted">{METRICS.hum_sol.icone} Sol</dt>
                          <dd className={`font-semibold tabular-nums ${COULEUR[sol.etat]}`}>{sol.valeur !== null ? arrondi(sol.valeur) : "—"}<span className="text-xs font-normal text-muted"> %</span></dd>
                        </div>
                        <div className="rounded-lg bg-black/[0.03] p-2 dark:bg-white/5" title="Lumière reçue depuis minuit">
                          <dt className="text-xs text-muted">☀️ Lumière du jour</dt>
                          <dd className={`font-semibold tabular-nums ${COULEUR[lumiere.etat]}`}>{lumiere.valeur !== null ? lumiere.valeur : "—"}<span className="text-xs font-normal text-muted"> mol/m²</span></dd>
                        </div>
                      </dl>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <p className="text-xs text-muted"><Link href="/carres" className="hover:underline">Gérer les carrés →</Link></p>
    </section>
  );
}
