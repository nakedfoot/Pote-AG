import Link from "next/link";
import CarreGraphic from "@/components/CarreGraphic";
import { plantsParCarre } from "@/lib/carre-plants";
import { METRICS, type Etat } from "@/lib/metrics";
import { dliAujourdhui, listCarres, listPlants, plantMesures } from "@/lib/queries";

const COULEUR = { ok: "text-green-700 dark:text-green-400", bas: "text-amber-600 dark:text-amber-400", haut: "text-red-600 dark:text-red-400", inconnu: "" } as const;
const arrondi = (v: number) => Math.round(v * 10) / 10;

type Releve = { valeur: number | null; etat: Etat };

/** Humidité du sol d'un carré : capteur le plus sec parmi ceux de ses plants. Lumière : intégrale du jour du premier capteur de luminosité. */
export function releves(plants: ReturnType<typeof listPlants>): { sol: Releve; lumiere: Releve } {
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
  const dessins = plantsParCarre(carres);

  const parZone = new Map<string, typeof carres>();
  for (const c of carres) parZone.set(c.zone_nom, [...(parZone.get(c.zone_nom) ?? []), c]);

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">🟩 Carrés <span className="font-normal text-muted">· {carres.length}</span></h2>
      {[...parZone].map(([zone, liste]) => (
        <div key={zone} className="space-y-2">
          <h3 className="text-sm font-semibold text-muted">📍 {zone}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-4">
            {liste.map((c) => {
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
        </div>
      ))}
      <p className="text-xs text-muted"><Link href="/carres" className="hover:underline">Gérer les carrés →</Link></p>
    </section>
  );
}
