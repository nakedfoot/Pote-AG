"use client";

import Link from "next/link";
import { useRef } from "react";
import Icon, { estIcone, type IconName } from "@/components/Icons";

export type LigneKpi = { href?: string; titre: string; sous?: string; detail?: string };

/** Emoji historiques -> illustrations. */
const ILLUSTRATION: Record<string, IconName> = { "🌱": "carotte", "💧": "goutte", "🚿": "arrosoir", "⚠️": "alerte", "📡": "ondes", "🧺": "tomate" };
const illustration = (i: string): IconName | null => (estIcone(i) ? i : ILLUSTRATION[i] ?? null);

/** Pastille KPI cliquable : ouvre une fenêtre modale avec le détail des éléments comptés. */
export default function KpiModal({
  icone, valeur, label, alerte, titre, lignes, vide = "Rien à signaler.",
}: {
  icone: string; valeur: number; label: string; alerte?: boolean; titre: string; lignes: LigneKpi[]; vide?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={`card flex w-full items-center gap-3 text-left transition hover:-translate-y-0.5 hover:shadow-md ${alerte && valeur > 0 ? "border-amber-400" : ""}`}
        aria-haspopup="dialog"
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-border bg-background" aria-hidden>
          {illustration(icone) ? <Icon name={illustration(icone)!} className="h-10 w-10" /> : <span className="text-3xl">{icone}</span>}
        </span>
        <div>
          <div className="font-serif text-3xl font-bold leading-none">{valeur}</div>
          <div className="mt-1 text-xs text-muted">{label}</div>
        </div>
      </button>
      <dialog
        ref={ref}
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-xl border border-border bg-card p-0 text-inherit shadow-2xl backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 font-semibold">{illustration(icone) ? <Icon name={illustration(icone)!} className="h-7 w-7" /> : icone} {titre} <span className="font-normal text-muted">· {lignes.length}</span></h2>
          <button type="button" onClick={() => ref.current?.close()} className="btn-secondary px-2 py-1 text-sm" aria-label="Fermer">✕</button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-4 py-2">
          {lignes.length === 0 ? (
            <p className="py-4 text-sm text-muted">{vide}</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {lignes.map((l, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <div className="min-w-0 flex-1">
                    {l.href ? <Link href={l.href} className="font-medium hover:underline">{l.titre}</Link> : <span className="font-medium">{l.titre}</span>}
                    {l.sous && <div className="truncate text-xs text-muted">{l.sous}</div>}
                  </div>
                  {l.detail && <div className="text-right text-xs font-medium text-amber-700 dark:text-amber-400">{l.detail}</div>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  );
}
