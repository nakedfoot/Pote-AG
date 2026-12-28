"use server";

import { revalidatePath } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { derniereHauteur } from "@/lib/queries";
import { removePlantNow, snapshotLive, syncAllNow, syncPlantNow } from "@/lib/mqtt-service";
import { copyUpload, deleteUpload, saveUpload } from "@/lib/image";
import { FIELD_KEYS, ajouterSemaines, formatMois, MOIS_COLS, NUMBER_FIELDS, parseMois, parseSourcesData } from "@/lib/botanique";
import { estTypePlante, formatDimensions } from "@/lib/carres";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const nul = (v: string) => (v === "" ? null : v);
const num = (f: FormData, k: string) => {
  const v = s(f, k).replace(",", ".");
  return v === "" || Number.isNaN(Number(v)) ? null : Number(v);
};

// ---- Zones ----
export async function saveZone(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id")) || 0;
  const nom = s(formData, "nom");
  const couleur = s(formData, "couleur") || "#16a34a";
  if (!nom) redirect("/zones", RedirectType.replace);
  if (id) run("UPDATE zone SET nom = ?, couleur = ? WHERE id = ?", nom, couleur, id);
  else run("INSERT INTO zone (nom, couleur) VALUES (?, ?)", nom, couleur);
  syncAllNow().catch(() => {});
  revalidatePath("/", "layout");
  redirect("/zones", RedirectType.replace);
}

export async function deleteZone(formData: FormData) {
  await requireUser();
  run("DELETE FROM zone WHERE id = ?", Number(formData.get("id")));
  syncAllNow().catch(() => {});
  revalidatePath("/", "layout");
  redirect("/zones", RedirectType.replace);
}

// ---- Carrés ----
export async function saveCarre(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id")) || 0;
  const zone = Number(formData.get("zone_id"));
  const nom = s(formData, "nom");
  if (!nom || !zone) redirect("/carres", RedirectType.replace);
  const pos = (k: string) => {
    const v = num(formData, k);
    return v !== null && v > 0 ? v : null;
  };
  const longueur = pos("longueur_cm");
  const largeur = pos("largeur_cm");
  const hauteur = pos("hauteur_cm");
  const dim = formatDimensions(longueur, largeur, hauteur);
  const expo = nul(s(formData, "exposition"));
  const pieds = formData.get("pieds") ? 1 : 0;
  let carreId = id;
  if (id) run("UPDATE carre SET zone_id = ?, nom = ?, dimensions = ?, longueur_cm = ?, largeur_cm = ?, hauteur_cm = ?, pieds = ?, exposition = ? WHERE id = ?", zone, nom, dim, longueur, largeur, hauteur, pieds, expo, id);
  else carreId = Number(run("INSERT INTO carre (zone_id, nom, dimensions, longueur_cm, largeur_cm, hauteur_cm, pieds, exposition) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", zone, nom, dim, longueur, largeur, hauteur, pieds, expo).lastInsertRowid);

  // Sondes du carré : plusieurs par carré, et une même sonde peut servir à plusieurs carrés
  const sondes = [...new Set(formData.getAll("capteur_ids").map(Number).filter((n) => Number.isInteger(n) && n > 0))]
    .filter((cid) => get("SELECT 1 FROM capteur WHERE id = ? AND commutable = 0", cid));
  run("DELETE FROM carre_capteur WHERE carre_id = ?", carreId);
  for (const cid of sondes) {
    run("INSERT INTO carre_capteur (carre_id, capteur_id) VALUES (?, ?)", carreId, cid);
    // Première mesure tout de suite, sans attendre le prochain message de la sonde
    for (const l of all<{ champ: string }>("SELECT champ FROM carre_capteur_champ WHERE carre_id = ? AND capteur_id = ?", carreId, cid)) snapshotLive(cid, l.champ);
  }
  for (const p of all<{ id: number }>("SELECT id FROM plant WHERE carre_id = ?", carreId)) syncPlantNow(p.id);
  syncAllNow().catch(() => {});
  revalidatePath("/", "layout");
  redirect("/carres", RedirectType.replace);
}

export async function deleteCarre(formData: FormData) {
  await requireUser();
  run("DELETE FROM carre WHERE id = ?", Number(formData.get("id")));
  syncAllNow().catch(() => {});
  revalidatePath("/", "layout");
  redirect("/carres", RedirectType.replace);
}

// ---- Plants ----
export async function savePlant(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id")) || 0;
  const nom = s(formData, "nom");
  if (!nom) redirect(id ? `/plants/${id}/edit` : "/plants/new", RedirectType.replace);

  // Champs botaniques : seuils, calendrier (mois "3,4,5") et caractéristiques
  const botanique: Record<string, string | number | null> = {};
  for (const k of FIELD_KEYS) {
    if (NUMBER_FIELDS.has(k)) botanique[k] = num(formData, k);
    else if ((MOIS_COLS as readonly string[]).includes(k)) botanique[k] = nul(formatMois(parseMois(s(formData, k))));
    else botanique[k] = nul(s(formData, k));
  }
  // Provenance : on ne garde que les champs encore renseignés
  const sources = parseSourcesData(s(formData, "sources_data"));
  for (const k of Object.keys(sources.champs) as (keyof typeof sources.champs)[]) if (botanique[k] === null) delete sources.champs[k];

  const date_semis = nul(s(formData, "date_semis"));
  const date_plantation = nul(s(formData, "date_plantation"));
  const rawGerm = num(formData, "duree_germination_semaines");
  const rawPousse = num(formData, "duree_pousse_semaines");
  const duree_germination_semaines = rawGerm !== null && rawGerm >= 0 ? rawGerm : null;
  const duree_pousse_semaines = rawPousse !== null && rawPousse >= 0 ? rawPousse : null;
  const date_plantation_prevue = nul(s(formData, "date_plantation_prevue")) ?? ajouterSemaines(date_semis, duree_germination_semaines);
  const date_recolte_prevue = nul(s(formData, "date_recolte_prevue")) ?? ajouterSemaines(date_plantation, duree_pousse_semaines);

  const base = {
    carre_id: Number(formData.get("carre_id")) || null,
    nom,
    variete: nul(s(formData, "variete")),
    photo: nul(s(formData, "photo")),
    opb_pid: nul(s(formData, "opb_pid")),
    opb_data: nul(s(formData, "opb_data")),
    date_semis,
    duree_germination_semaines,
    date_plantation_prevue,
    date_plantation,
    duree_pousse_semaines,
    date_recolte_prevue,
    statut: s(formData, "statut") || "croissance",
    notes: nul(s(formData, "notes")),
    type_plante: estTypePlante(s(formData, "type_plante")) ? s(formData, "type_plante") : null,
    quantite: Math.min(9999, Math.max(1, Math.round(num(formData, "quantite") ?? 1))),
    ...botanique,
    sources_data: JSON.stringify(sources),
  };
  const cols = Object.keys(base);
  const vals = Object.values(base) as (string | number | null)[];

  const previousPhoto = id ? get<{ photo: string | null }>("SELECT photo FROM plant WHERE id = ?", id)?.photo ?? null : null;
  let plantId = id;
  if (id) {
    // Changement de carré : la position dans l'ancien carré n'a plus de sens
    run(
      "UPDATE plant SET plan_x = CASE WHEN carre_id IS ? THEN plan_x END, plan_y = CASE WHEN carre_id IS ? THEN plan_y END, plan_w = CASE WHEN carre_id IS ? THEN plan_w END, plan_h = CASE WHEN carre_id IS ? THEN plan_h END WHERE id = ?",
      base.carre_id, base.carre_id, base.carre_id, base.carre_id, id,
    );
    run(`UPDATE plant SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, ...vals, id);
  } else {
    const r = run(
      `INSERT INTO plant (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      ...vals,
    );
    plantId = Number(r.lastInsertRowid);
  }
  // Photo envoyée depuis l'appareil (remplace la photo OpenPlantbook ou précédente)
  let photo = base.photo;
  const file = formData.get("photo_file");
  if (file instanceof File && file.size > 0 && file.type.startsWith("image/")) {
    try {
      photo = await saveUpload(file, plantId);
      run("UPDATE plant SET photo = ? WHERE id = ?", photo, plantId);
    } catch {
      /* image illisible : on conserve l'ancienne photo */
    }
  }
  if (previousPhoto && previousPhoto !== photo) deleteUpload(previousPhoto);

  // Hauteur mesurée : une nouvelle entrée d'historique si la valeur a changé
  const hauteur = num(formData, "hauteur_actuelle");
  if (hauteur !== null && hauteur > 0 && derniereHauteur(plantId)?.hauteur_cm !== hauteur) {
    run("INSERT INTO plant_hauteur (plant_id, date, hauteur_cm) VALUES (?, ?, ?)", plantId, new Date().toISOString().slice(0, 10), hauteur);
  }
  syncPlantNow(plantId);
  revalidatePath("/", "layout");
  redirect(`/plants/${plantId}`, RedirectType.replace);
}

export async function addHauteur(formData: FormData) {
  await requireUser();
  const plantId = Number(formData.get("plant_id"));
  const cm = num(formData, "hauteur_cm");
  if (cm !== null && cm > 0 && get("SELECT 1 FROM plant WHERE id = ?", plantId)) {
    run(
      "INSERT INTO plant_hauteur (plant_id, date, hauteur_cm, commentaire) VALUES (?, ?, ?, ?)",
      plantId,
      s(formData, "date") || new Date().toISOString().slice(0, 10),
      cm,
      nul(s(formData, "commentaire")),
    );
    syncPlantNow(plantId);
  }
  revalidatePath("/", "layout");
  redirect(`/plants/${plantId}?tab=hauteur`, RedirectType.replace);
}

/** Saisie rapide : enregistre une nouvelle hauteur pour chaque plant fourni. Retourne les ids enregistrés. */
export async function saveHauteurs(entries: { plant_id: number; hauteur_cm: number }[]): Promise<number[]> {
  await requireUser();
  const date = new Date().toISOString().slice(0, 10);
  const saved: number[] = [];
  for (const e of entries) {
    const plantId = Number(e.plant_id);
    const cm = Number(e.hauteur_cm);
    if (!Number.isFinite(cm) || cm <= 0 || !get("SELECT 1 FROM plant WHERE id = ?", plantId)) continue;
    run("INSERT INTO plant_hauteur (plant_id, date, hauteur_cm) VALUES (?, ?, ?)", plantId, date, cm);
    syncPlantNow(plantId);
    saved.push(plantId);
  }
  revalidatePath("/plants");
  return saved;
}

export async function deleteHauteur(formData: FormData) {
  await requireUser();
  const plantId = Number(formData.get("plant_id"));
  run("DELETE FROM plant_hauteur WHERE id = ? AND plant_id = ?", Number(formData.get("id")), plantId);
  syncPlantNow(plantId);
  revalidatePath("/", "layout");
  redirect(`/plants/${plantId}?tab=hauteur`, RedirectType.replace);
}

export async function deletePlant(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  const photo = get<{ photo: string | null }>("SELECT photo FROM plant WHERE id = ?", id)?.photo;
  run("DELETE FROM plant WHERE id = ?", id);
  deleteUpload(photo);
  removePlantNow(id);
  revalidatePath("/", "layout"); // listes, synthèse, calendrier… : plus de plant supprimé en cache
  redirect("/plants", RedirectType.replace);
}

/** Duplique un plant : toutes ses données, sa photo (copiée) et journal vide. */
export async function dupliquerPlant(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  const src = get<Record<string, string | number | null>>("SELECT * FROM plant WHERE id = ?", id);
  if (!src) redirect("/", RedirectType.replace);
  const cols = Object.keys(src).filter((c) => c !== "id" && c !== "created_at");
  // La copie est décalée sur le carré pour ne pas être cachée sous l'original
  const decale = (v: string | number | null) => (typeof v === "number" ? Math.min(1, v + 0.06) : v);
  const vals = cols.map((c) => (c === "nom" ? `${src.nom} (copie)` : c === "plan_x" || c === "plan_y" ? decale(src[c]) : src[c]));
  const r = run(`INSERT INTO plant (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, ...vals);
  const newId = Number(r.lastInsertRowid);
  // Photo téléversée : copie du fichier, pour que supprimer l'un des plants n'efface pas la photo de l'autre
  const photo = typeof src.photo === "string" ? src.photo : null;
  if (photo?.startsWith("/uploads/")) run("UPDATE plant SET photo = ? WHERE id = ?", copyUpload(photo, newId), newId);
  syncPlantNow(newId);
  revalidatePath("/", "layout");
  redirect(`/plants/${newId}/edit`, RedirectType.replace);
}

export async function addEvenement(formData: FormData) {
  await requireUser();
  const plantId = Number(formData.get("plant_id"));
  const type = s(formData, "type") || "note";
  const date = s(formData, "date") || new Date().toISOString().slice(0, 10);
  run(
    "INSERT INTO evenement (plant_id, type, date, commentaire) VALUES (?, ?, ?, ?)",
    plantId,
    type,
    date,
    nul(s(formData, "commentaire")),
  );
  syncPlantNow(plantId);
  revalidatePath("/", "layout");
  redirect(`/plants/${plantId}?tab=journal`, RedirectType.replace);
}

/** Action rapide depuis l'accueil : note un arrosage aujourd'hui et rafraîchit la page. */
/** Affecte (ou réaffecte) un plant à un carré, sans passer par le formulaire complet. */
export async function affecterPlant(formData: FormData) {
  await requireUser();
  const plantId = Number(formData.get("plant_id"));
  const carreId = Number(formData.get("carre_id")) || null;
  run(
    "UPDATE plant SET plan_x = CASE WHEN carre_id IS ? THEN plan_x END, plan_y = CASE WHEN carre_id IS ? THEN plan_y END, plan_w = CASE WHEN carre_id IS ? THEN plan_w END, plan_h = CASE WHEN carre_id IS ? THEN plan_h END, carre_id = ? WHERE id = ?",
    carreId, carreId, carreId, carreId, carreId, plantId,
  );
  syncPlantNow(plantId);
  revalidatePath("/", "layout");
}

export async function arroser(formData: FormData) {
  await requireUser();
  const plantId = Number(formData.get("plant_id"));
  run("INSERT INTO evenement (plant_id, type, date) VALUES (?, 'arrosage', ?)", plantId, new Date().toISOString().slice(0, 10));
  syncPlantNow(plantId);
  revalidatePath("/", "layout"); // accueil « Plants » et page Synthèse
}
