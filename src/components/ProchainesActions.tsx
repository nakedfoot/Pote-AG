import Link from "next/link";
import { ACTIONS_SYNTHESE, prochainesActions, type ActionSynthese } from "@/lib/prochaines-actions";

const COULEURS: Record<ActionSynthese, string> = {
  semis: "from-lime-500 to-lime-400",
  plantation: "from-green-600 to-emerald-400",
  recolte: "from-amber-500 to-orange-400",
  taille: "from-slate-500 to-slate-400",
};

/** Vignettes de la synthèse : prochaines actions du calendrier, par mois (pas de date précise). */
export default function ProchainesActions() {
  const data = prochainesActions();
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">
        🗓️ Prochaines actions <Link href="/calendrier" className="ml-2 text-sm font-normal hover:underline">Voir le calendrier →</Link>
      </h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-4">
        {(Object.keys(ACTIONS_SYNTHESE) as ActionSynthese[]).map((k) => {
          const a = ACTIONS_SYNTHESE[k];
          const items = data[k];
          return (
            <article key={k} className="card relative flex flex-col gap-2 overflow-hidden pt-5">
              <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${COULEURS[k]}`} aria-hidden />
              <h3 className="font-semibold">{a.icone} {a.label} <span className="font-normal text-muted">· {items.length}</span></h3>
              {items.length === 0 ? (
                <p className="text-sm text-muted">Rien de prévu.</p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {items.map((i) => (
                    <li key={`${i.kind}-${i.id}`} className="flex items-baseline justify-between gap-2 py-1.5">
                      {i.kind === "plant" ? (
                        <Link href={`/plants/${i.id}`} className="min-w-0 truncate hover:underline">{i.nom}</Link>
                      ) : (
                        <Link href="/calendrier" className="min-w-0 truncate hover:underline">{i.nom} <span className="text-xs text-muted">· à envisager</span></Link>
                      )}
                      <span className={`shrink-0 text-xs capitalize ${i.enCours ? "font-semibold text-green-700 dark:text-green-400" : "text-muted"}`} title={i.enCours ? "En cours ce mois-ci" : undefined}>
                        {i.quand}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
