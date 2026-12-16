import { MOIS_INITIALES, MOIS_NOMS, PERIODE_KEYS, PERIODES, PROVIDERS, parseMois, type PeriodeKey, type ProviderId } from "@/lib/botanique";

const COULEUR: Record<PeriodeKey, string> = {
  semis: "bg-lime-600 text-white",
  plantation: "bg-green-600 text-white",
  floraison: "bg-pink-500 text-white",
  fructification: "bg-red-500 text-white",
  recolte: "bg-amber-500 text-white",
  taille: "bg-slate-500 text-white",
  dormance: "bg-sky-600 text-white",
};

type Props = {
  /** Valeurs par colonne (mois_plantation…) au format "3,4,5" */
  valeurs: Partial<Record<string, unknown>>;
  /** Source de chaque colonne (affichée à droite de la ligne) */
  sources?: Partial<Record<string, ProviderId>>;
  /** Mois mis en évidence (1-12) */
  moisCourant?: number;
  /** Mode saisie : clic sur un mois pour l'ajouter / le retirer */
  onToggle?: (col: string, mois: number) => void;
  /** Masquer les lignes vides (affichage) */
  masquerVides?: boolean;
};

function moisDeDate(dateIso: unknown): number | null {
  if (typeof dateIso !== "string") return null;
  const m = /^\d{4}-(\d{2})-\d{2}/.exec(dateIso.trim());
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 12 ? n : null;
}

/** Calendrier annuel : une ligne par période, une colonne par mois. */
export default function Calendrier({ valeurs, sources, moisCourant, onToggle, masquerVides }: Props) {
  const moisDe = (k: PeriodeKey) => {
    const base = parseMois(valeurs[PERIODES[k].col] as string | null);
    const prevu = k === "plantation" ? moisDeDate(valeurs.date_plantation_prevue) : k === "recolte" ? moisDeDate(valeurs.date_recolte_prevue) : null;
    return prevu && !base.includes(prevu) ? [...base, prevu] : base;
  };
  const lignes = PERIODE_KEYS.filter((k) => !masquerVides || moisDe(k).length > 0);
  return (
    <div className="overflow-x-auto p-1">
      <div className="grid min-w-[30rem] grid-cols-[7rem_repeat(12,minmax(1.6rem,1fr))_4.5rem] items-center gap-1 text-xs">
        <span />
        {MOIS_INITIALES.map((m, i) => (
          <span key={i} title={MOIS_NOMS[i]} className={`text-center ${moisCourant === i + 1 ? "font-bold text-green-700" : "text-muted"}`}>{m}</span>
        ))}
        <span />
        {lignes.map((k) => {
          const col = PERIODES[k].col;
          const mois = moisDe(k);
          const src = sources?.[col];
          return (
            <div key={k} className="contents">
              <span className="text-sm">{PERIODES[k].icone} {PERIODES[k].label}</span>
              {MOIS_INITIALES.map((_, i) => {
                const on = mois.includes(i + 1);
                const cls = `h-6 rounded ${on ? COULEUR[k] : "bg-black/5 dark:bg-white/5"} ${moisCourant === i + 1 ? "ring-2 ring-green-700/60" : ""}`;
                return onToggle ? (
                  <button
                    key={i}
                    type="button"
                    title={`${PERIODES[k].label} : ${MOIS_NOMS[i]}`}
                    aria-pressed={on}
                    onClick={() => onToggle(col, i + 1)}
                    className={`${cls} hover:opacity-80`}
                  />
                ) : (
                  <span key={i} title={on ? `${PERIODES[k].label} : ${MOIS_NOMS[i]}` : undefined} className={cls} />
                );
              })}
              <span className="truncate pl-1 text-muted">{src ? PROVIDERS[src] : ""}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
