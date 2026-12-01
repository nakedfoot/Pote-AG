import Link from "next/link";
import { Gauge } from "@/components/Charts";
import { listZonesIrrigation, BATTERIE_BASSE, type CapteurZone, type ZoneIrrigation } from "@/lib/irrigation-zones";
import type { EtatCanal } from "@/lib/irrigation-service";
import { METRICS } from "@/lib/metrics";
import { ilYa } from "@/lib/queries";

const ETATS: Record<EtatCanal, { icone: string; label: string; classe: string; bord: string }> = {
  ouvert: { icone: "💧", label: "Vanne ouverte", classe: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200", bord: "from-blue-500 to-cyan-400" },
  pause: { icone: "🕒", label: "Pause entre paliers", classe: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200", bord: "from-sky-500 to-blue-400" },
  attente: { icone: "⏳", label: "Attente mesure", classe: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200", bord: "from-sky-500 to-blue-400" },
  bloque: { icone: "⛔", label: "Bloqué", classe: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200", bord: "from-amber-500 to-orange-400" },
  inutile: { icone: "✅", label: "Sol assez humide", classe: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200", bord: "from-green-500 to-emerald-400" },
  ok: { icone: "✅", label: "Prêt", classe: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200", bord: "from-green-500 to-emerald-400" },
  inactif: { icone: "⚪", label: "Inactif", classe: "bg-black/5 text-muted dark:bg-white/10", bord: "from-gray-400 to-gray-300" },
  manuel: { icone: "🖐️", label: "Mode manuel", classe: "bg-black/5 text-muted dark:bg-white/10", bord: "from-gray-400 to-gray-300" },
  pause_globale: { icone: "⏸", label: "Pause globale", classe: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200", bord: "from-amber-500 to-orange-400" },
  hors_ligne: { icone: "🔌", label: "MQTT hors ligne", classe: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200", bord: "from-red-500 to-rose-400" },
  inconnu: { icone: "…", label: "Calcul en cours", classe: "bg-black/5 text-muted dark:bg-white/10", bord: "from-gray-400 to-gray-300" },
};

const COULEUR_ETAT = { ok: "text-green-700 dark:text-green-400", bas: "text-amber-600 dark:text-amber-400", haut: "text-red-600 dark:text-red-400", inconnu: "" } as const;
const DOT = { ok: "bg-green-500", bas: "bg-amber-500", haut: "bg-red-500", inconnu: "bg-gray-400" } as const;
const arrondi = (v: number) => Math.round(v * 10) / 10;
const plage = (min: number | null, max: number | null) => (min !== null && max !== null ? `${min} – ${max}` : min !== null ? `≥ ${min}` : max !== null ? `≤ ${max}` : "—");

function Capteur({ c }: { c: CapteurZone }) {
  const m = METRICS[c.metrique];
  return (
    <li className="flex items-center gap-2 py-1.5 text-sm" title={`${c.capteur} — ${c.plants.join(", ")}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[c.etat]}`} aria-hidden />
      <span aria-hidden>{m.icone}</span>
      <span className="min-w-0 flex-1 truncate">{m.label}</span>
      {c.batterie !== null && c.batterie <= BATTERIE_BASSE && <span className="rounded-full bg-red-100 px-1.5 text-xs text-red-700" title={`Batterie ${c.batterie} %`}>🔋</span>}
      {c.perime && <span className="text-xs text-amber-600" title={`Dernière mesure ${ilYa(c.ts)}`}>⏱</span>}
      <span className={`font-semibold tabular-nums ${COULEUR_ETAT[c.etat]}`}>
        {c.valeur !== null ? arrondi(c.valeur) : "—"} <span className="text-xs font-normal text-muted">{m.unite}</span>
      </span>
    </li>
  );
}

function Vignette({ z }: { z: ZoneIrrigation }) {
  const { canal: c, reference: ref } = z;
  const e = ETATS[c.etat];
  const sol = z.capteurs.filter((x) => x.metrique === "hum_sol");
  const { min: pMin, max: pMax } = z.plageSol;
  const horsPlage = (v: number | null) => v !== null && (v < pMin || v > pMax);
  const secs = sol.filter((x) => x.valeur !== null && x.valeur < pMin).length;
  const autres = z.capteurs.filter((x) => x.metrique !== "hum_sol");
  return (
    <article className="card relative flex flex-col gap-3 overflow-hidden pt-5 transition hover:shadow-md">
      <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${e.bord} ${c.etat === "ouvert" ? "animate-pulse" : ""}`} aria-hidden />

      <header className="flex items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-2xl ${e.classe}`} aria-hidden>🚿</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold leading-tight">{c.nom}</h3>
          <div className="truncate text-xs text-muted">
            {c.carres.length ? `🟩 ${c.carres.map((x) => x.nom).join(", ")}` : "Aucun carré rattaché"} · 🌱 {z.plants.length}
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${e.classe}`}>{e.icone} {e.label}</span>
      </header>

      {/* Humidité du sol vs seuils de déclenchement */}
      <div className="rounded-lg bg-black/[0.03] p-3 dark:bg-white/5">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted" title="Valeur du capteur le plus sec">{METRICS.hum_sol.icone} Humidité du sol (la plus basse)</span>
          <span className={`text-2xl font-semibold tabular-nums ${horsPlage(c.humidite) ? "text-red-600 dark:text-red-400" : ""}`}>
            {c.humidite !== null ? arrondi(c.humidite) : "—"}<span className="ml-0.5 text-sm font-normal text-muted">%</span>
          </span>
        </div>
        <div className="mt-2"><Gauge value={c.humidite} min={pMin} max={pMax} /></div>
        <div className="mt-1.5 flex justify-between text-xs text-muted">
          <span>🚦 Déclenche sous <b className="text-foreground">{c.config.seuil} %</b></span>
          <span>🎯 Cible <b className="text-foreground">{c.config.cible} %</b></span>
        </div>
        <div className="mt-1 text-xs text-muted" title="Mini le plus haut et maxi le plus bas des plants du canal">🌱 Plage des plants : <b className="text-foreground">{pMin} – {pMax} %</b></div>
        {secs > 0 && sol.length > 1 && <div className="mt-1 text-xs text-amber-700 dark:text-amber-400">{secs}/{sol.length} capteur(s) sous la plage</div>}
      </div>

      <p className="text-xs text-muted">
        {c.message}
        {c.secondesRestantes !== null && ` · ${Math.floor(c.secondesRestantes / 60)} min ${String(c.secondesRestantes % 60).padStart(2, "0")} s`}
      </p>

      {/* Détails repliables : capteurs, valeurs de déclenchement, réglage */}
      <details className="group mt-auto">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="inline-block transition-transform group-open:rotate-90">▶</span>
          <span className="group-open:hidden">Afficher les détails</span>
          <span className="hidden group-open:inline">Masquer les détails</span>
        </summary>
        <div className="mt-3 flex flex-col gap-3">
      {/* Capteurs */}
      <section>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">📡 Capteurs <span className="font-normal normal-case">· {z.capteurs.length}</span></h4>
        {z.capteurs.length === 0 ? (
          <p className="py-1.5 text-sm text-muted">Aucun capteur associé aux plants de cette zone.</p>
        ) : (
          <ul className="divide-y divide-border">
            {[...sol, ...autres].map((x) => <Capteur key={x.cle} c={x} />)}
          </ul>
        )}
      </section>

      {/* Seuils du plant de référence */}
      <section className="rounded-lg border border-dashed border-border p-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">🚦 Valeurs de déclenchement</h4>
        {ref ? (
          <Link href={`/plants/${ref.id}`} className="mt-0.5 block truncate text-xs hover:underline" title="Plant dont le seuil d'humidité est le plus exigeant : il déclenche l'arrosage en premier">
            Plant pilote : <b>{ref.nom}</b>{ref.variete ? ` · ${ref.variete}` : ""}
          </Link>
        ) : (
          <p className="mt-0.5 text-xs text-muted">Aucun plant de la zone n&apos;a de seuil d&apos;humidité du sol : valeurs du canal uniquement.</p>
        )}
        <dl className="mt-2 grid grid-cols-[auto_1fr_auto] items-baseline gap-x-2 gap-y-1 text-sm">
          {z.seuils.map((s) => (
            <div key={s.metrique} className="contents">
              <dt aria-hidden>{METRICS[s.metrique].icone}</dt>
              <dd className="truncate text-xs text-muted" title={s.note}>{s.note ?? METRICS[s.metrique].label}</dd>
              <dd className="text-right font-medium tabular-nums">{plage(s.min, s.max)} <span className="text-xs font-normal text-muted">{METRICS[s.metrique].unite}</span></dd>
            </div>
          ))}
        </dl>
      </section>

      <Link href="/irrigation" className="text-xs text-muted hover:underline">Régler ce canal →</Link>
        </div>
      </details>
    </article>
  );
}

export default function ZonesIrrigation() {
  const zones = listZonesIrrigation();
  if (zones.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">🚿 Zones d&apos;irrigation <span className="font-normal text-muted">· {zones.length}</span></h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(22rem,100%),1fr))] gap-4">
        {zones.map((z) => <Vignette key={z.canal.id} z={z} />)}
      </div>
    </section>
  );
}
