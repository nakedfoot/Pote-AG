import Link from "next/link";
import { addProjet, deleteProjet, resetCalendrierPlages, saveCalendrierPlages } from "@/app/actions/calendrier";
import CalendrierGlobal from "@/components/CalendrierGlobal";
import { lignesCalendrier } from "@/lib/calendrier";

export const dynamic = "force-dynamic";

export default async function CalendrierPage({ searchParams }: PageProps<"/calendrier">) {
  const sp = await searchParams;
  const now = new Date();
  const demande = Number(typeof sp.annee === "string" ? sp.annee : "");
  const annee = Number.isInteger(demande) && demande >= 2000 && demande <= 2100 ? demande : now.getFullYear();
  const { plants, projets } = lignesCalendrier(annee);
  const nav = "rounded-lg px-3 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/5";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Calendrier</h1>
        <div className="flex items-center gap-1">
          <Link href={`/calendrier?annee=${annee - 1}`} className={nav} aria-label="Année précédente">‹</Link>
          <span className="min-w-12 text-center font-medium">{annee}</span>
          <Link href={`/calendrier?annee=${annee + 1}`} className={nav} aria-label="Année suivante">›</Link>
          {annee !== now.getFullYear() && <Link href="/calendrier" className={nav}>Aujourd&apos;hui</Link>}
        </div>
      </div>
      <CalendrierGlobal
        annee={annee}
        aujourdhui={now.toISOString().slice(0, 10)}
        plants={plants}
        projets={projets}
        saveAction={saveCalendrierPlages}
        resetAction={resetCalendrierPlages}
        addProjetAction={addProjet}
        deleteProjetAction={deleteProjet}
      />
    </div>
  );
}
