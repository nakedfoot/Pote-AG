"use client";

import Link from "next/link";
import { useState } from "react";
import { MOIS_INITIALES, MOIS_NOMS } from "@/lib/botanique";
import { ACTIONS, type ActionKey, type Ligne, type Plage } from "@/lib/calendrier-shared";

type Act = (f: FormData) => Promise<void>;
type Props = {
  annee: number;
  aujourdhui: string; // YYYY-MM-DD
  plants: Ligne[];
  projets: Ligne[];
  saveAction: Act;
  resetAction: Act;
  addProjetAction: Act;
  deleteProjetAction: Act;
};

const JOUR = 86400000;
const ts = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const LANE = 18;

function Geometrie(annee: number) {
  const debut = Date.UTC(annee, 0, 1);
  const total = (Date.UTC(annee + 1, 0, 1) - debut) / JOUR;
  const gauche = (d: string) => Math.max(0, Math.min(100, ((ts(d) - debut) / JOUR / total) * 100));
  const droite = (d: string) => Math.max(0, Math.min(100, (((ts(d) - debut) / JOUR + 1) / total) * 100));
  const mois = MOIS_NOMS.map((_, i) => (Date.UTC(annee, i + 1, 1) - Date.UTC(annee, i, 1)) / JOUR);
  return { gauche, droite, mois, total };
}

const fr = (d: string) => new Date(ts(d)).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const plageFr = (p: Plage) => (p.debut === p.fin ? fr(p.debut) : `${fr(p.debut)} → ${fr(p.fin)}`);

function MoisPicker({ name, label }: { name: string; label: string }) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (m: number) => setSel((s) => (s.includes(m) ? s.filter((x) => x !== m) : [...s, m]));
  return (
    <div>
      <div className="mb-1 text-xs font-semibold text-muted">{label}</div>
      <input type="hidden" name={name} value={sel.join(",")} />
      <div className="flex gap-1">
        {MOIS_INITIALES.map((m, i) => (
          <button
            key={i}
            type="button"
            title={MOIS_NOMS[i]}
            aria-pressed={sel.includes(i + 1)}
            onClick={() => toggle(i + 1)}
            className={`h-7 w-7 rounded text-xs ${sel.includes(i + 1) ? "bg-green-700 text-white" : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"}`}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}

type Edition = { ligne: Ligne; action: ActionKey };

function Editeur({ annee, edition, onChange, onClose, saveAction, resetAction, deleteProjetAction }: {
  annee: number; edition: Edition; onChange: (e: Edition) => void; onClose: () => void;
  saveAction: Act; resetAction: Act; deleteProjetAction: Act;
}) {
  const { ligne, action } = edition;
  const voie = ligne.voies[action]!;
  const initiales = (voie.manuel ?? voie.defaut).length ? (voie.manuel ?? voie.defaut) : [{ debut: `${annee}-01-01`, fin: `${annee}-01-01` }];
  // La clé force la réinitialisation des champs quand on change de ligne, d'action ou d'année
  const cle = `${ligne.kind}-${ligne.id}-${action}-${annee}`;
  const [plages, setPlages] = useState<{ debut: string; fin: string }[]>(initiales);
  const [vu, setVu] = useState(cle);
  if (vu !== cle) {
    setVu(cle);
    setPlages(initiales);
  }
  const maj = (i: number, k: "debut" | "fin", v: string) => setPlages((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const hidden = (
    <>
      <input type="hidden" name="kind" value={ligne.kind} />
      <input type="hidden" name="id" value={ligne.id} />
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="annee" value={annee} />
    </>
  );
  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">
          {ligne.nom} <span className="text-sm font-normal text-muted">· dates {annee}</span>
        </h2>
        <button type="button" onClick={onClose} className="text-sm underline">Fermer</button>
      </div>
      <div className="flex flex-wrap gap-1">
        {ligne.actions.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onChange({ ligne, action: k })}
            aria-pressed={k === action}
            className={`rounded-lg px-3 py-1 text-sm ${k === action ? "bg-green-700 text-white" : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"}`}
          >
            {ACTIONS[k].icone} {ACTIONS[k].label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">
        {voie.manuel ? "Dates saisies à la main (elles remplacent celles de la fiche)." : voie.defaut.length ? "Dates issues de la fiche : modifiez-les pour les remplacer." : "Aucune date sur la fiche : ajoutez-en."}
      </p>
      <form action={saveAction} className="space-y-2">
        {hidden}
        {plages.map((p, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
            <input type="date" name="debut" value={p.debut} onChange={(e) => maj(i, "debut", e.target.value)} required className="input w-auto" />
            <span aria-hidden>→</span>
            <input type="date" name="fin" value={p.fin} min={p.debut} onChange={(e) => maj(i, "fin", e.target.value)} required className="input w-auto" />
            <button type="button" onClick={() => setPlages((l) => l.filter((_, j) => j !== i))} className="text-xs underline" aria-label="Retirer cette période">Retirer</button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setPlages((l) => [...l, { debut: `${annee}-01-01`, fin: `${annee}-01-01` }])} className="btn-secondary">+ Ajouter une période</button>
          <button className="btn">Enregistrer</button>
        </div>
      </form>
      <div className="flex flex-wrap gap-2 border-t border-border pt-2">
        {voie.manuel && (
          <form action={resetAction}>
            {hidden}
            <button className="btn-secondary">Revenir aux dates de la fiche</button>
          </form>
        )}
        {ligne.kind === "plant" && <Link href={`/plants/${ligne.id}/edit`} className="btn-secondary">Modifier les mois de la fiche</Link>}
        {ligne.kind === "projet" && (
          <form action={deleteProjetAction}>
            <input type="hidden" name="id" value={ligne.id} />
            <button className="btn-danger">Supprimer ce plant envisagé</button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function CalendrierGlobal({ annee, aujourdhui, plants, projets, saveAction, resetAction, addProjetAction, deleteProjetAction }: Props) {
  const g = Geometrie(annee);
  const [edition, setEdition] = useState<Edition | null>(null);
  const auj = aujourdhui.slice(0, 4) === String(annee) ? g.gauche(aujourdhui) : null;

  // Mois « cumulés » en pourcentage pour tracer les séparateurs
  const seps = g.mois.map((_, i) => (g.mois.slice(0, i).reduce((a, b) => a + b, 0) / g.total) * 100);

  const rendreLigne = (l: Ligne) => {
    const voies = l.actions.filter((k) => {
      const v = l.voies[k]!;
      return (v.manuel ?? v.defaut).length > 0 || v.reel;
    });
    const nb = Math.max(1, voies.length);
    return (
      <div key={`${l.kind}-${l.id}`} className="contents">
        <div className="sticky left-0 z-10 flex items-center justify-between gap-1 border-t border-border bg-card px-2 py-1">
          <div className="min-w-0">
            {l.kind === "plant" ? (
              <Link href={`/plants/${l.id}`} className="block truncate text-sm font-medium hover:underline">{l.nom}</Link>
            ) : (
              <span className="block truncate text-sm font-medium">{l.nom}</span>
            )}
            {l.sous && <span className="block truncate text-xs text-muted">{l.sous}</span>}
          </div>
          <button
            type="button"
            title="Modifier les dates"
            aria-label={`Modifier les dates de ${l.nom}`}
            onClick={() => setEdition({ ligne: l, action: voies[0] ?? l.actions[0] })}
            className="shrink-0 rounded px-1.5 py-0.5 text-sm hover:bg-black/5 dark:hover:bg-white/10"
          >
            ✎
          </button>
        </div>
        <div className="relative border-t border-border" style={{ height: nb * LANE + 8 }}>
          {seps.map((left, i) => (
            <span key={i} aria-hidden className="absolute inset-y-0 border-l border-border/60" style={{ left: `${left}%` }} />
          ))}
          {voies.length === 0 && <span className="absolute inset-0 flex items-center pl-2 text-xs text-muted">Aucune date — ✎ pour en ajouter</span>}
          {voies.map((k, idx) => {
            const v = l.voies[k]!;
            const manuel = v.manuel !== null;
            const plages = v.manuel ?? v.defaut;
            return (
              <div key={k} className="absolute inset-x-0" style={{ top: 4 + idx * LANE, height: LANE - 2 }}>
                {plages.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setEdition({ ligne: l, action: k })}
                    title={`${ACTIONS[k].label} : ${plageFr(p)}${manuel ? " (saisi)" : " (fiche)"}`}
                    className={`absolute h-full min-w-1 rounded-sm ${ACTIONS[k].couleur} ${manuel ? "" : "opacity-60"} hover:opacity-100`}
                    style={{ left: `${g.gauche(p.debut)}%`, width: `${Math.max(0.4, g.droite(p.fin) - g.gauche(p.debut))}%` }}
                  />
                ))}
                {v.reel && (
                  <span
                    title={`${ACTIONS[k].label} (date de la fiche) : ${fr(v.reel)}`}
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-white bg-black/70 dark:border-black dark:bg-white"
                    style={{ left: `${g.gauche(v.reel)}%` }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const titre = (t: string) => (
    <div className="col-span-2 bg-black/5 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted dark:bg-white/5">{t}</div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {Object.values(ACTIONS).map((a) => (
          <span key={a.label} className="flex items-center gap-1"><span className={`inline-block h-3 w-4 rounded-sm ${a.couleur}`} />{a.label}</span>
        ))}
        <span className="flex items-center gap-1"><span className="inline-block h-3 w-4 rounded-sm bg-gray-500" />plein : saisi à la main</span>
        <span className="flex items-center gap-1"><span className="inline-block h-3 w-4 rounded-sm bg-gray-500 opacity-60" />pâle : mois de la fiche</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rotate-45 border-2 border-white bg-black/70 dark:border-black dark:bg-white" />date réelle du plant</span>
      </div>

      <div className="card overflow-x-auto p-0">
        <div className="relative grid min-w-[56rem] grid-cols-[13rem_1fr]">
          <div className="sticky left-0 z-10 bg-card" />
          <div className="flex text-xs text-muted">
            {g.mois.map((j, i) => (
              <span key={i} className="border-l border-border/60 py-1 text-center capitalize" style={{ flex: j }} title={MOIS_NOMS[i]}>
                {MOIS_NOMS[i].slice(0, 4)}{MOIS_NOMS[i].length > 4 ? "." : ""}
              </span>
            ))}
          </div>
          {titre("Au jardin")}
          {plants.length === 0 && <div className="col-span-2 p-3 text-sm text-muted">Aucun plant pour le moment.</div>}
          {plants.map(rendreLigne)}
          {titre("À envisager (pas encore au jardin)")}
          {projets.length === 0 && <div className="col-span-2 p-3 text-sm text-muted">Aucun plant envisagé : ajoutez-en ci-dessous.</div>}
          {projets.map(rendreLigne)}
          {auj !== null && (
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[13rem] right-0">
              <span className="absolute inset-y-0 w-0.5 bg-red-500/70" style={{ left: `${auj}%` }} title="Aujourd'hui" />
            </div>
          )}
        </div>
      </div>

      {edition && (
        <Editeur
          annee={annee}
          edition={edition}
          onChange={setEdition}
          onClose={() => setEdition(null)}
          saveAction={saveAction}
          resetAction={resetAction}
          deleteProjetAction={deleteProjetAction}
        />
      )}

      <form action={addProjetAction} className="card space-y-3">
        <h2 className="font-semibold">Ajouter un plant à envisager</h2>
        <p className="text-xs text-muted">Un plant que vous n&apos;avez pas encore mais que vous pourriez semer ou planter. Indiquez les mois conseillés ; vous pourrez ensuite ajuster les dates précises (✎).</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="nom" placeholder="Nom (ex. Carotte, Courgette…)" required className="input" />
          <input name="notes" placeholder="Note (facultatif)" className="input" />
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <MoisPicker name="mois_semis" label="Mois de semis" />
          <MoisPicker name="mois_plantation" label="Mois de plantation" />
          <MoisPicker name="mois_recolte" label="Mois de récolte (facultatif)" />
        </div>
        <button className="btn">Ajouter</button>
      </form>
    </div>
  );
}
