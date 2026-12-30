import { saveSonde } from "@/app/actions/sondes";
import AutoRefresh from "@/components/AutoRefresh";
import { ilYa } from "@/lib/queries";
import { listSondesAdmin } from "@/lib/sondes";

export const dynamic = "force-dynamic";

export default function SondesPage() {
  const sondes = listSondesAdmin();
  const nbActives = sondes.filter((s) => s.actif).length;
  return (
    <div className="max-w-4xl space-y-6">
      <AutoRefresh seconds={60} />
      <div>
        <h1 className="text-2xl font-semibold">📡 Sondes</h1>
        <p className="mt-1 text-sm text-muted">
          Sondes détectées par Zigbee2MQTT. Cochez celles qui servent dans le potager, puis les types de données utiles pour chacune :
          seuls ces choix sont pris en compte dans le reste de l&apos;application. · {nbActives} sur {sondes.length} disponible(s)
        </p>
      </div>

      {sondes.length === 0 && (
        <p className="card text-sm text-muted">Aucune sonde détectée pour l&apos;instant. Vérifiez la <a className="underline" href="/settings/mqtt">connexion MQTT</a>.</p>
      )}

      <div className="space-y-4">
        {sondes.map((s) => (
          <form key={s.id} action={saveSonde} className={`card space-y-3 border-l-4 ${s.actif ? "border-l-green-600" : "border-l-transparent opacity-80"}`}>
            <input type="hidden" name="id" value={s.id} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" name="actif" defaultChecked={s.actif} className="h-4 w-4" />
                📡 {s.nom}
                {s.modele && <span className="text-xs font-normal text-muted">{s.modele}</span>}
              </label>
              <span className="text-xs text-muted">dernier message : {ilYa(s.ts)}</span>
            </div>

            {s.types.length === 0 ? (
              <p className="text-sm text-muted">Aucune donnée remontée par cette sonde pour l&apos;instant.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {s.types.map((t) => (
                  <li key={t.champ}>
                    <label className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5">
                      <input type="checkbox" name="champs" value={t.champ} defaultChecked={t.retenu} className="h-4 w-4" />
                      <span>{t.icone} {t.label}</span>
                      <span className="ml-auto text-xs text-muted">
                        {t.valeur !== null ? `${Math.round(t.valeur * 10) / 10} ${t.unite}` : "—"}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <button className="btn">Enregistrer</button>
          </form>
        ))}
      </div>
    </div>
  );
}
