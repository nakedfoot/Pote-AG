"use client";

import { useState, useTransition } from "react";
import { saveHauteurs } from "@/app/actions/garden";

export type LigneHauteur = {
  id: number;
  nom: string;
  variete: string | null;
  groupe: string;
  derniere: number | null;
  date: string | null;
};

const parse = (v: string) => {
  const n = Number(v.replace(",", "."));
  return v.trim() === "" || !Number.isFinite(n) || n <= 0 ? null : n;
};

export default function SaisieHauteurs({ lignes }: { lignes: LigneHauteur[] }) {
  const [vals, setVals] = useState<Record<number, string>>({});
  const [derniere, setDerniere] = useState<Record<number, number>>(
    Object.fromEntries(lignes.filter((l) => l.derniere !== null).map((l) => [l.id, l.derniere as number])),
  );
  const [ok, setOk] = useState<Set<number>>(new Set());
  const [pending, start] = useTransition();

  const enregistrer = (ids: number[]) => {
    const entries = ids.flatMap((id) => {
      const cm = parse(vals[id] ?? "");
      return cm === null ? [] : [{ plant_id: id, hauteur_cm: cm }];
    });
    if (entries.length === 0) return;
    start(async () => {
      const saved = await saveHauteurs(entries);
      const done = new Set(saved);
      setDerniere((d) => ({ ...d, ...Object.fromEntries(entries.filter((e) => done.has(e.plant_id)).map((e) => [e.plant_id, e.hauteur_cm])) }));
      setVals((v) => Object.fromEntries(Object.entries(v).filter(([k]) => !done.has(Number(k)))));
      setOk(done);
    });
  };

  const aSauver = lignes.filter((l) => parse(vals[l.id] ?? "") !== null).map((l) => l.id);
  let groupe = "";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {aSauver.length} valeur(s) à enregistrer · {ok.size > 0 && `✅ ${ok.size} enregistrée(s)`}
        </p>
        <button className="btn" disabled={pending || aSauver.length === 0} onClick={() => enregistrer(aSauver)}>
          💾 Tout sauvegarder{aSauver.length > 0 && ` (${aSauver.length})`}
        </button>
      </div>
      <div className="card divide-y divide-border p-0">
        {lignes.map((l) => {
          const entete = l.groupe !== groupe ? ((groupe = l.groupe), true) : false;
          const valide = parse(vals[l.id] ?? "") !== null;
          return (
            <div key={l.id}>
              {entete && <div className="bg-black/5 px-3 py-1 text-xs font-semibold text-muted dark:bg-white/5">{l.groupe}</div>}
              <form
                className="flex items-center gap-2 px-3 py-2"
                onSubmit={(e) => { e.preventDefault(); enregistrer([l.id]); }}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{l.nom}{l.variete && <span className="font-normal text-muted"> · {l.variete}</span>}</div>
                  <div className="text-xs text-muted">
                    {derniere[l.id] !== undefined ? `Dernière : ${derniere[l.id]} cm${l.date && !ok.has(l.id) ? ` (${l.date})` : ""}` : "Aucune mesure"}
                    {ok.has(l.id) && " ✅"}
                  </div>
                </div>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="cm"
                  aria-label={`Nouvelle hauteur de ${l.nom} (cm)`}
                  className="input w-24"
                  value={vals[l.id] ?? ""}
                  onChange={(e) => { setVals((v) => ({ ...v, [l.id]: e.target.value })); setOk((o) => { const n = new Set(o); n.delete(l.id); return n; }); }}
                />
                <button className="btn-secondary" disabled={pending || !valide}>Enregistrer</button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
