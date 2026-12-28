import { listSondes, type Sonde } from "@/lib/sondes";
import { BATTERIE_BASSE, ilYa } from "@/lib/queries";
import { Z2M_FIELD_HINTS } from "@/lib/metrics";

const arrondi = (v: number) => Math.round(v * 100) / 100;

function Vignette({ s }: { s: Sonde }) {
  const batBasse = s.batterie !== null && s.batterie <= BATTERIE_BASSE;
  const sol = s.champs.find((c) => Z2M_FIELD_HINTS.hum_sol.includes(c.champ));
  const autres = s.champs.filter((c) => c !== sol);
  return (
    <article className="card flex flex-col gap-3">
      <header className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-xl dark:bg-green-900/40" aria-hidden>📡</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold leading-tight" title={s.nom}>{s.nom}</h3>
          <div className="truncate text-xs text-muted">{s.modele ?? "Modèle inconnu"}</div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${s.perime ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200" : "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200"}`}
          title={s.perime ? "Aucune communication récente" : "Communique normalement"}
        >
          {s.perime ? "⏱ Silencieuse" : "✅ En ligne"}
        </span>
      </header>

      <div className="flex items-baseline justify-between rounded-lg bg-black/[0.03] px-3 py-2 dark:bg-white/5">
        <span className="text-xs text-muted">💧 Humidité du sol</span>
        <span className="text-2xl font-semibold tabular-nums">
          {sol ? arrondi(sol.valeur) : "—"}<span className="ml-0.5 text-sm font-normal text-muted">{sol ? sol.unite : "%"}</span>
        </span>
      </div>

      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="inline-block transition-transform group-open:rotate-90">▶</span>
          <span className="group-open:hidden">Afficher les détails</span>
          <span className="hidden group-open:inline">Masquer les détails</span>
        </summary>
        <div className="mt-3 flex flex-col gap-3">
      {autres.length === 0 ? (
        <p className="text-sm text-muted">Aucune autre mesure reçue depuis le démarrage de l&apos;appli.</p>
      ) : (
        <ul className="divide-y divide-border">
          {autres.map((c) => (
            <li key={c.champ} className="flex items-center gap-2 py-1.5 text-sm">
              <span aria-hidden>{c.icone}</span>
              <span className="min-w-0 flex-1 truncate" title={c.champ}>{c.label}</span>
              <span className="font-semibold tabular-nums">
                {arrondi(c.valeur)} <span className="text-xs font-normal text-muted">{c.unite}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <dl className="grid grid-cols-3 gap-2 rounded-lg bg-black/[0.03] p-2 text-center text-xs dark:bg-white/5">
        <div>
          <dt className="text-muted">🔋 Batterie</dt>
          <dd className={`font-semibold tabular-nums ${batBasse ? "text-red-600 dark:text-red-400" : ""}`}>{s.batterie !== null ? `${arrondi(s.batterie)} %` : "—"}</dd>
        </div>
        <div>
          <dt className="text-muted">📶 Signal</dt>
          <dd className="font-semibold tabular-nums">{s.signal !== null ? `${arrondi(s.signal)}` : "—"}</dd>
        </div>
        <div>
          <dt className="text-muted">⚡ Tension</dt>
          <dd className="font-semibold tabular-nums">{s.tension !== null ? `${arrondi(s.tension)} mV` : "—"}</dd>
        </div>
      </dl>

      <div className="space-y-0.5 text-xs text-muted">
        <div>🕒 Dernier message : {ilYa(s.ts)}</div>
        {s.carres.length > 0 && <div className="truncate" title={s.carres.join(", ")}>🟩 {s.carres.join(", ")}</div>}
        {s.plants.length > 0 && <div className="truncate" title={s.plants.join(", ")}>🌱 {s.plants.join(", ")}</div>}
      </div>
        </div>
      </details>
    </article>
  );
}

export default function SondesSynthese() {
  const sondes = listSondes();
  if (sondes.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">📡 Sondes <span className="font-normal text-muted">· {sondes.length}</span></h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-4">
        {sondes.map((s) => <Vignette key={s.id} s={s} />)}
      </div>
    </section>
  );
}
