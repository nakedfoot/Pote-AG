"use client";

import { useActionState } from "react";
import { saveSonde, type EtatSauvegarde } from "@/app/actions/sondes";
import type { SondeAdmin } from "@/lib/sondes";

const INITIAL: EtatSauvegarde = { statut: "idle" };

/** Carte d'une sonde : disponibilité + types de données retenus, avec retour visuel à l'enregistrement. */
export default function SondeForm({ s, vu }: { s: SondeAdmin; vu: string }) {
  const [etat, action, pending] = useActionState(saveSonde, INITIAL);
  return (
    <form action={action} className={`card space-y-3 border-l-4 ${s.actif ? "border-l-green-600" : "border-l-transparent opacity-80"}`}>
      <input type="hidden" name="id" value={s.id} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" name="actif" defaultChecked={s.actif} className="h-4 w-4" />
          📡 {s.nom}
          {s.modele && <span className="text-xs font-normal text-muted">{s.modele}</span>}
        </label>
        <span className="text-xs text-muted">dernier message : {vu}</span>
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
                <span className="ml-auto text-xs text-muted">{t.valeur !== null ? `${Math.round(t.valeur * 10) / 10} ${t.unite}` : "—"}</span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
        {!pending && etat.statut === "ok" && (
          <span key={etat.ts} role="status" className="rounded-full bg-green-100 px-3 py-1 text-sm text-green-800">✅ Modifications enregistrées</span>
        )}
        {!pending && etat.statut === "erreur" && (
          <span role="alert" className="rounded-full bg-red-100 px-3 py-1 text-sm text-red-800">⚠️ {etat.message}</span>
        )}
      </div>
    </form>
  );
}
