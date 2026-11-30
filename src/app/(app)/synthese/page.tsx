import { redirect } from "next/navigation";

// La synthèse est désormais la page d'accueil.
export default function SynthesePage() {
  redirect("/");
}
