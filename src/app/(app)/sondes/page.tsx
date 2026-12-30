import AutoRefresh from "@/components/AutoRefresh";
import SondeForm from "@/components/SondeForm";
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
        {sondes.map((s) => <SondeForm key={s.id} s={s} vu={ilYa(s.ts)} />)}
      </div>
    </div>
  );
}
