"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { all, get, majMetriquesCapteurs, run } from "@/lib/db";
import { snapshotLive, syncAllNow } from "@/lib/mqtt-service";

export type EtatSauvegarde = { statut: "idle" } | { statut: "ok"; ts: number } | { statut: "erreur"; message: string };

/** Rend une sonde disponible (ou non) dans l'application et fixe les types de données retenus. */
export async function saveSonde(_prev: EtatSauvegarde, formData: FormData): Promise<EtatSauvegarde> {
  await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || !get("SELECT 1 FROM capteur WHERE id = ? AND commutable = 0", id)) {
    return { statut: "erreur", message: "Sonde introuvable" };
  }
  const actif = formData.get("actif") ? 1 : 0;
  const champs = [...new Set(formData.getAll("champs").map(String).filter((c) => c.length > 0))];

  run("UPDATE capteur SET actif = ? WHERE id = ?", actif, id);
  run("DELETE FROM capteur_champ_actif WHERE capteur_id = ?", id);
  for (const c of champs) run("INSERT INTO capteur_champ_actif (capteur_id, champ) VALUES (?, ?)", id, c);
  majMetriquesCapteurs();

  // Première mesure tout de suite pour les types retenus, sans attendre le prochain message de la sonde
  if (actif) for (const l of all<{ champ: string }>("SELECT champ FROM capteur_metrique WHERE capteur_id = ?", id)) snapshotLive(id, l.champ);
  syncAllNow().catch(() => {});
  revalidatePath("/", "layout");
  return { statut: "ok", ts: Date.now() };
}
