import type { VanneStats } from "@/lib/vanne-stats";

const arrondi = (v: number) => Math.round(v * 10) / 10;
const mmss = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}` : s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")} s` : `${Math.round(s)} s`);

function Tuile({ icone, titre, children, alerte }: { icone: string; titre: string; children: React.ReactNode; alerte?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${alerte ? "border-red-400 bg-red-50 dark:bg-red-950/30" : "border-border bg-black/[0.02] dark:bg-white/[0.03]"}`}>
      <div className="mb-1.5 text-xs font-medium text-muted">{icone} {titre}</div>
      {children}
    </div>
  );
}

function Barre({ pct, classe }: { pct: number; classe: string }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
      <div className={`h-full rounded-full ${classe}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

/** Qualité du signal Zigbee (linkquality 0–255) en 4 barres. */
function Signal({ v }: { v: number }) {
  const niveau = v >= 180 ? 4 : v >= 120 ? 3 : v >= 60 ? 2 : 1;
  const classe = niveau >= 3 ? "fill-green-500" : niveau === 2 ? "fill-amber-500" : "fill-red-500";
  return (
    <svg viewBox="0 0 28 20" className="h-6 w-8" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={i * 7} y={20 - (i + 1) * 5} width="5" height={(i + 1) * 5} rx="1" className={i < niveau ? classe : "fill-black/15 dark:fill-white/15"} />
      ))}
    </svg>
  );
}

function Puce({ children, ton = "neutre" }: { children: React.ReactNode; ton?: "neutre" | "ok" | "alerte" | "info" }) {
  const c = { neutre: "bg-black/5 text-muted dark:bg-white/10", ok: "bg-green-100 text-green-800", alerte: "bg-red-100 text-red-700", info: "bg-amber-100 text-amber-800" }[ton];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${c}`}>{children}</span>;
}

export default function VanneStatsView({ s, vu }: { s: VanneStats; vu: string }) {
  const { appareil: a, reglages: r, cycle } = s;
  const bat = a.batterie;
  return (
    <div className="space-y-3 border-t border-border p-3 text-sm">
      {/* Bandeau d'état */}
      <div className="flex flex-wrap items-center gap-2">
        {s.anomalie && <Puce ton={s.anomalie.alerte ? "alerte" : "ok"}>{s.anomalie.alerte ? "⚠️" : "✅"} {s.anomalie.label}</Puce>}
        {s.verrou !== null && <Puce>{s.verrou ? "🔒 Verrou enfant" : "🔓 Sans verrou"}</Puce>}
        {a.majDispo && <Puce ton="info">⬆️ Mise à jour disponible</Puce>}
        {r.reportPluie && <Puce ton="info">🌧️ Report pluie jusqu&apos;au {r.reportPluie}</Puce>}
      </div>

      {/* Tuiles de mesures */}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {bat !== null && (
          <Tuile icone="🔋" titre="Batterie" alerte={bat <= 20}>
            <div className="mb-1.5 text-xl font-bold">{bat} %</div>
            <Barre pct={bat} classe={bat > 50 ? "bg-green-500" : bat > 20 ? "bg-amber-500" : "bg-red-500"} />
          </Tuile>
        )}
        {a.signal !== null && (
          <Tuile icone="📶" titre="Signal Zigbee">
            <div className="flex items-end justify-between">
              <div className="text-xl font-bold">{a.signal}<span className="text-xs font-normal text-muted"> / 255</span></div>
              <Signal v={a.signal} />
            </div>
          </Tuile>
        )}
        {s.enCours && (
          <Tuile icone="💧" titre="Arrosage en cours">
            <div className="text-xl font-bold">{s.enCours.volume !== null ? `${arrondi(s.enCours.volume)} ${s.unite}` : "—"}</div>
            <div className="text-xs text-muted">{s.enCours.dureeS !== null ? mmss(s.enCours.dureeS) : "—"}</div>
          </Tuile>
        )}
        {s.derniereHeure && (
          <Tuile icone="🕐" titre="Dernière heure">
            <div className="text-xl font-bold">{s.derniereHeure.volume !== null ? `${arrondi(s.derniereHeure.volume)} ${s.unite}` : "—"}</div>
            <div className="text-xs text-muted">{s.derniereHeure.dureeS !== null ? mmss(s.derniereHeure.dureeS) : "—"}</div>
          </Tuile>
        )}
      </div>

      {/* Dernier cycle : frise début → fin */}
      {cycle && (
        <div className="rounded-xl border border-border p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted">🔄 Dernier cycle</span>
            <Puce ton={cycle.enCours ? "info" : "ok"}>{cycle.statut}</Puce>
            {cycle.declenchement && <Puce>{cycle.declenchement}</Puce>}
            {cycle.mode && <Puce>{cycle.mode}</Puce>}
          </div>
          <div className="flex items-center gap-2">
            <div className="text-center">
              <div className="text-xs text-muted">Début</div>
              <div className="font-semibold">{cycle.debut ?? "—"}</div>
            </div>
            <div className="relative h-1 flex-1 rounded-full bg-blue-200 dark:bg-blue-900">
              <span className="absolute -left-1 -top-1 h-3 w-3 rounded-full bg-blue-500" />
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-blue-500" />
              <span className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap text-xs text-muted">
                {cycle.dureeS !== null ? mmss(cycle.dureeS) : ""}{cycle.volume !== null ? ` · ${arrondi(cycle.volume)} ${s.unite}` : ""}
              </span>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted">Fin</div>
              <div className="font-semibold">{cycle.fin ?? "—"}</div>
            </div>
          </div>
          <div className="h-3" />
        </div>
      )}

      {/* Réglages en puces */}
      <div className="flex flex-wrap gap-2">
        {r.dureeS !== null && <Puce>⏱ Durée par défaut {mmss(r.dureeS)}</Puce>}
        {r.volume !== null && <Puce>🪣 Volume par défaut {arrondi(r.volume)} {s.unite}</Puce>}
        {r.alarmeFuite && <Puce ton={r.alarmeFuite.actif ? "ok" : "neutre"}>{r.alarmeFuite.actif ? "🔔" : "🔕"} Alarme fuite{r.alarmeFuite.actif && r.alarmeFuite.minutes !== null ? ` (${r.alarmeFuite.minutes} min)` : ""}</Puce>}
        {r.alarmeManque && <Puce ton={r.alarmeManque.actif ? "ok" : "neutre"}>{r.alarmeManque.actif ? "🔔" : "🔕"} Alarme manque d&apos;eau{r.alarmeManque.actif && r.alarmeManque.minutes !== null ? ` (${r.alarmeManque.minutes} min)` : ""}</Puce>}
        {r.fermetureAuto !== null && <Puce ton={r.fermetureAuto ? "ok" : "neutre"}>{r.fermetureAuto ? "🛑 Fermeture auto si manque d'eau" : "Pas de fermeture auto"}</Puce>}
        {a.firmware && <Puce>💾 v{a.firmware}</Puce>}
      </div>

      <div className="text-xs text-muted">Dernier message de la vanne : {vu}{a.vu ? ` · vue le ${a.vu}` : ""}</div>
    </div>
  );
}
