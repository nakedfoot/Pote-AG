"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Cloture, Vigne } from "@/components/Deco";
import Icon, { type IconName } from "@/components/Icons";

type Item = { href: string; label: string; icon: IconName };

const MAIN: Item[] = [
  { href: "/", label: "Synthèse", icon: "maison" },
  { href: "/plants", label: "Plants", icon: "carotte" },
  { href: "/vue-potager", label: "Vue potager", icon: "arbre" },
  { href: "/calendrier", label: "Calendrier", icon: "calendrier" },
];

const AGENCEMENT: Item[] = [
  { href: "/carres", label: "Carrés", icon: "bac" },
  { href: "/zones", label: "Zones", icon: "zone" },
  { href: "/irrigation", label: "Irrigation", icon: "arrosoir" },
  { href: "/sondes", label: "Sondes", icon: "ondes" },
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

function NavLink({ item, active, onNavigate, petit }: { item: Item; active: boolean; onNavigate: () => void; petit?: boolean }) {
  return (
    <Link href={item.href} prefetch onClick={onNavigate} className={`nav-item ${active ? "nav-item-actif" : ""}`}>
      <span className={`nav-pastille ${petit ? "h-8 w-8" : "h-10 w-10"}`}>
        <Icon name={item.icon} className={petit ? "h-6 w-6" : "h-8 w-8"} />
      </span>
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
  const [manualAgencement, setManualAgencement] = useState<boolean | null>(null);
  const agencementOpen = manualAgencement ?? AGENCEMENT.some((i) => pathname.startsWith(i.href));
  const isActive = (href: string) => (href === "/" ? pathname === "/" : href === "/plants" ? pathname.startsWith("/plants") : pathname.startsWith(href));
  return (
    <>
    <header className="sticky top-0 z-40 flex items-center justify-between border-b-2 border-dashed border-border bg-card px-4 py-2 md:hidden">
      <span className="flex items-center gap-2 font-serif text-xl font-bold text-green-800 dark:text-green-300"><Icon name="tournesol" className="h-8 w-8" /> Potager</span>
      <div className="flex items-center gap-2">
        {topRight}
        <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" aria-expanded={open} className="rounded-lg px-3 py-1.5 text-xl hover:bg-black/5 dark:hover:bg-white/5">☰</button>
      </div>
    </header>
    {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={close} aria-hidden />}
    <aside className={`fixed inset-y-0 left-0 z-50 menu-lateral flex w-64 flex-col gap-1 overflow-y-auto px-3 pb-2 transition-transform md:relative md:w-64 md:shrink-0 md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <Vigne />
      <div className="relative mb-4 mt-9">
        <div className="enseigne">
          <span className="flex items-center justify-center gap-2 font-serif text-2xl font-bold">
            <Icon name="tournesol" className="h-9 w-9" /> Potager
          </span>
          <small>Notre jardin</small>
        </div>
        <button type="button" onClick={close} aria-label="Fermer le menu" className="absolute -right-1 -top-7 rounded-full bg-card px-2 text-sm shadow md:hidden">✕</button>
      </div>
      <nav className="flex flex-col gap-1.5">
        {MAIN.map((i) => (
          <NavLink key={i.href} item={i} active={isActive(i.href)} onNavigate={close} />
        ))}
      </nav>
      <button
        type="button"
        onClick={() => setManualAgencement(!agencementOpen)}
        aria-expanded={agencementOpen}
        aria-controls="menu-agencement"
        className="menu-section"
      >
        <Icon name="zone" className="h-5 w-5" />
        <span>Agencement</span>
        <span aria-hidden className={`ml-auto transition-transform ${agencementOpen ? "rotate-90" : ""}`}>›</span>
      </button>
      {agencementOpen && (
        <nav id="menu-agencement" className="flex flex-col gap-1">
          {AGENCEMENT.map((i) => (
            <NavLink key={i.href} item={i} active={isActive(i.href)} onNavigate={close} petit />
          ))}
        </nav>
      )}
      <button
        type="button"
        onClick={() => setManual(!settingsOpen)}
        aria-expanded={settingsOpen}
        aria-controls="menu-parametres"
        className="menu-section"
      >
        <Icon name="reglages" className="h-5 w-5" />
        <span>Paramètres</span>
        <span aria-hidden className={`ml-auto transition-transform ${settingsOpen ? "rotate-90" : ""}`}>›</span>
      </button>
      {settingsOpen && (
        <nav id="menu-parametres" className="flex flex-col gap-1">
          {SETTINGS.map((i) => (
            <NavLink key={i.href} item={i} active={isActive(i.href)} onNavigate={close} petit />
          ))}
        </nav>
      )}
      <div className="mt-auto pt-6">
        <Cloture />
      </div>
    </aside>
    </>
  );
}
