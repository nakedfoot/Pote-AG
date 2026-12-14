import Link from "next/link";
import SaisieHauteurs, { type LigneHauteur } from "@/components/SaisieHauteurs";
import { derniereHauteur, listPlants } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function SaisieHauteursPage() {
  const lignes: LigneHauteur[] = listPlants()
    .map((p) => {
      const h = derniereHauteur(p.id);
      return {
        id: p.id,
        nom: p.nom,
        variete: p.variete,
        groupe: p.zone_nom ? `📍 ${p.zone_nom} · 🟩 ${p.carre_nom ?? "—"}` : "Non affectés",
        derniere: h?.hauteur_cm ?? null,
        date: h?.date ?? null,
      };
    })
    .sort((a, b) => Number(a.groupe === "Non affectés") - Number(b.groupe === "Non affectés") || a.groupe.localeCompare(b.groupe) || a.nom.localeCompare(b.nom));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">📏 Saisie rapide des hauteurs</h1>
        <Link href="/plants" className="btn-secondary">← Plants</Link>
      </div>
      {lignes.length === 0 ? <p className="card text-sm text-muted">Aucun plant.</p> : <SaisieHauteurs lignes={lignes} />}
    </div>
  );
}
