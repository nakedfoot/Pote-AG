"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import Icon, { type IconName } from "@/components/Icons";

type Item = { href: string; label: string; icon: IconName };

const MAIN: Item[] = [
  { href: "/", label: "Synthèse", icon: "maison" },
  { href: "/plants", label: "Plants", icon: "carotte" },
  { href: "/calendrier", label: "Calendrier", icon: "calendrier" },
  { href: "/vue-potager", label: "Vue potager", icon: "arbre" },
  { href: "/zones", label: "Zones", icon: "feuille" },
  { href: "/carres", label: "Carrés", icon: "bac" },
  { href: "/irrigation", label: "Irrigation", icon: "arrosoir" },
];

const SETTINGS: Item[] = [
  { href: "/settings/mqtt", label: "Connexion MQTT", icon: "ondes" },
  { href: "/settings/sources", label: "Sources botaniques", icon: "livre" },
  { href: "/settings/users", label: "Utilisateurs", icon: "personne" },
];

/** Petit indicateur sur le lien cliqué tant que la page n'est pas arrivée. */
function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden className="ml-auto h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null;
}

function NavLink({ item, active, onNavigate }: { item: Item; active: boolean; onNavigate: () => void }) {
  const base = "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors";
  const cls = active
    ? `${base} bg-green-600/15 font-semibold text-green-800 shadow-[inset_3px_0_0_var(--color-green-600)] dark:text-green-300`
    : `${base} hover:bg-green-600/10`;
  return (
    <Link href={item.href} prefetch className={cls} onClick={onNavigate}>
      <Icon name={item.icon} />
      <span>{item.label}</span>
      <Pending />
    </Link>
  );
}

export default function Sidebar({ topRight }: { topRight: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false); // tiroir de navigation (mobile uniquement)
  const close = () => setOpen(false);
  // Replié par défaut ; déplié d'office quand on est sur une page de paramètres, sauf choix contraire de l'utilisateur.
  const [manual, setManual] = useState<boolean | null>(null);
  const settingsOpen = manual ?? pathname.startsWith("/settings");
  const isActive = (href: string) => (href === "/" ? pathname === "/" : href === "/plants" ? pathname.startsWith("/plants") : pathname.startsWith(href));
  return (
    <>
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-card px-4 py-2 md:hidden">
      <span className="flex items-center gap-2 font-serif text-xl font-bold text-green-800 dark:text-green-300"><Icon name="tournesol" className="h-6 w-6 text-amber-500" /> Potager</span>
      <div className="flex items-center gap-2">
        {topRight}
        <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" aria-expanded={open} className="rounded-lg px-3 py-1.5 text-xl hover:bg-black/5 dark:hover:bg-white/5">☰</button>
      </div>
    </header>
    {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={close} aria-hidden />}
    <aside className={`fixed inset-y-0 left-0 z-50 menu-lateral flex w-64 flex-col gap-1 overflow-y-auto border-r border-border bg-card p-3 transition-transform md:static md:w-60 md:shrink-0 md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex items-center justify-between px-3 py-3">
        <span className="flex items-center gap-2 font-serif text-2xl font-bold text-green-800 dark:text-green-300"><Icon name="tournesol" className="h-7 w-7 text-amber-500" /> Potager</span>
        <button type="button" onClick={close} aria-label="Fermer le menu" className="text-base md:hidden">✕</button>
      </div>
      <nav className="flex flex-col gap-1">
        {MAIN.map((i) => (
          <NavLink key={i.href} item={i} active={isActive(i.href)} onNavigate={close} />
        ))}
      </nav>
      <button
        type="button"
        onClick={() => setManual(!settingsOpen)}
        aria-expanded={settingsOpen}
        aria-controls="menu-parametres"
        className="mt-4 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted hover:bg-green-600/10"
      >
        <span className="flex items-center gap-2"><Icon name="reglages" className="h-4 w-4" /> Paramètres</span>
        <span aria-hidden className={`transition-transform ${settingsOpen ? "rotate-90" : ""}`}>›</span>
      </button>
      {settingsOpen && (
        <nav id="menu-parametres" className="flex flex-col gap-1">
          {SETTINGS.map((i) => (
            <NavLink key={i.href} item={i} active={isActive(i.href)} onNavigate={close} />
          ))}
        </nav>
      )}
    </aside>
    </>
  );
}
