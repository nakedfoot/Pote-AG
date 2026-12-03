"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { dansTerrain, empreinte, enCollision, getScene, type Rect } from "@/lib/plans";
import type { ActionResult } from "./settings";

/** Associe un plan (scène isométrique) à une zone, ou le retire (valeur vide). */
export async function setZoneScene(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  const scene = String(formData.get("scene") ?? "");
  if (!id) redirect("/zones");
  run("UPDATE zone SET scene = ? WHERE id = ?", getScene(scene) ? scene : null, id);
  revalidatePath("/zones");
  revalidatePath("/");
  redirect("/zones");
}

type Entree = { id: number; x: number | null; y: number | null; rot?: number };

/** Enregistre la position des carrés d'une zone sur son plan (x, y en m, coin avant-gauche ; null = retiré du plan). */
export async function saveSceneCarres(zoneId: number, json: string): Promise<ActionResult> {
  await requireUser();
  const zone = get<{ scene: string | null }>("SELECT scene FROM zone WHERE id = ?", Number(zoneId));
  const scene = getScene(zone?.scene);
  if (!scene) return { ok: false, message: "Cette zone n'a pas de plan." };
  let entrees: Entree[];
  try {
    entrees = JSON.parse(json);
    if (!Array.isArray(entrees)) throw new Error();
  } catch {
    return { ok: false, message: "Données invalides." };
  }
  const carres = all<{ id: number; longueur_cm: number | null; largeur_cm: number | null }>("SELECT id, longueur_cm, largeur_cm FROM carre WHERE zone_id = ?", Number(zoneId));
  const posees: { id: number; r: Rect; x: number; y: number; rot: number }[] = [];
  const retires: number[] = [];
  for (const e of entrees) {
    const c = carres.find((k) => k.id === Number(e.id));
    if (!c) continue;
    if (e.x === null || e.y === null) { retires.push(c.id); continue; }
    const rot = [90, 180, 270].includes(Number(e.rot)) ? Number(e.rot) : 0;
    const x = Math.round(Number(e.x) * 100) / 100, y = Math.round(Number(e.y) * 100) / 100;
    const { w, d } = empreinte(c.longueur_cm, c.largeur_cm, rot);
    const r = { x, y, w, d };
    if (!Number.isFinite(x) || !Number.isFinite(y) || !dansTerrain(scene, r)) return { ok: false, message: "Un carré sort du terrain." };
    posees.push({ id: c.id, r, x, y, rot });
  }
  for (const [i, a] of posees.entries()) {
    if (enCollision(scene, a.r, posees.filter((_, j) => j !== i).map((b) => b.r))) return { ok: false, message: "Un carré chevauche un autre carré ou un élément du plan." };
  }
  for (const p of posees) run("UPDATE carre SET scene_x = ?, scene_y = ?, scene_rot = ? WHERE id = ?", p.x, p.y, p.rot, p.id);
  for (const id of retires) run("UPDATE carre SET scene_x = NULL, scene_y = NULL, scene_rot = 0 WHERE id = ?", id);
  revalidatePath("/");
  revalidatePath("/zones");
  return { ok: true, message: "Plan enregistré." };
}
