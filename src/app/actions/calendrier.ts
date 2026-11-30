"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { formatMois, parseMois } from "@/lib/botanique";
import { ACTION_KEYS, type ActionKey } from "@/lib/calendrier-shared";
import { get, run } from "@/lib/db";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const nul = (v: string) => (v === "" ? null : v);

function cible(f: FormData) {
  const kind = s(f, "kind") === "projet" ? "projet" : "plant";
  const id = Number(f.get("id"));
  const action = s(f, "action") as ActionKey;
  const annee = Number(f.get("annee"));
  if (!id || !ACTION_KEYS.includes(action) || !Number.isInteger(annee) || annee < 1900 || annee > 2200) return null;
  return { kind, id, action, annee } as const;
}

/** Retire les dates saisies à la main d'une action pour l'année affichée. */
function effacer(c: NonNullable<ReturnType<typeof cible>>) {
  const col = c.kind === "plant" ? "plant_id" : "projet_id";
  run(`DELETE FROM cal_entree WHERE ${col} = ? AND action = ? AND fin >= ? AND debut <= ?`, c.id, c.action, `${c.annee}-01-01`, `${c.annee}-12-31`);
}

/** Remplace les dates de l'action (pour l'année) par celles saisies : champs « debut » / « fin » répétés. */
export async function saveCalendrierPlages(formData: FormData) {
  await requireUser();
  const c = cible(formData);
  if (!c) return;
  const debuts = formData.getAll("debut").map(String);
  const fins = formData.getAll("fin").map(String);
  effacer(c);
  const col = c.kind === "plant" ? "plant_id" : "projet_id";
  debuts.forEach((d, i) => {
    const f = fins[i] || d;
    if (!DATE.test(d) || !DATE.test(f)) return;
    run(`INSERT INTO cal_entree (${col}, action, debut, fin) VALUES (?, ?, ?, ?)`, c.id, c.action, d <= f ? d : f, d <= f ? f : d);
  });
  revalidatePath("/calendrier");
}

/** Revient aux dates de la fiche pour cette action et cette année. */
export async function resetCalendrierPlages(formData: FormData) {
  await requireUser();
  const c = cible(formData);
  if (!c) return;
  effacer(c);
  revalidatePath("/calendrier");
}

export async function addProjet(formData: FormData) {
  await requireUser();
  const nom = s(formData, "nom");
  if (!nom) return;
  const m = (k: string) => nul(formatMois(parseMois(s(formData, k))));
  run(
    "INSERT INTO projet_plant (nom, notes, mois_semis, mois_plantation, mois_recolte) VALUES (?, ?, ?, ?, ?)",
    nom, nul(s(formData, "notes")), m("mois_semis"), m("mois_plantation"), m("mois_recolte"),
  );
  revalidatePath("/calendrier");
}

export async function deleteProjet(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  if (id && get("SELECT 1 FROM projet_plant WHERE id = ?", id)) run("DELETE FROM projet_plant WHERE id = ?", id);
  revalidatePath("/calendrier");
}
