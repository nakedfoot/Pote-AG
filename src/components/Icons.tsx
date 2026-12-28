import type { ReactNode } from "react";

/**
 * Icônes dessinées « au trait » (traits arrondis, formes légèrement irrégulières), qui prennent la couleur du texte.
 * Grille 24 × 24, trait de 1,7.
 */
const PETALES = Array.from({ length: 8 }, (_, k) => k * 45);

const DESSINS = {
  /** Tournesol : logo */
  tournesol: (
    <>
      {PETALES.map((a) => (
        <ellipse key={a} cx="12" cy="5.2" rx="1.7" ry="3" transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  /** Maison : synthèse */
  maison: <path d="M3.5 11.2 12 4l8.5 7.2M5.5 9.7v9.8a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.7M10 20.5v-5.3h4v5.3" />,
  /** Carotte : plants */
  carotte: (
    <>
      <path d="M9.2 8.8l6 6c-2.2 2.7-6.7 5.7-10.7 4.7-1-4 2-8.5 4.7-10.7Z" />
      <path d="M12.2 11.8 13.5 5.5M12.2 11.8 18.5 8M12.2 11.8 19.5 13M8.3 14.3l1.6 1.6M6.9 17l1.4 1.4" />
    </>
  ),
  /** Calendrier avec une jeune pousse */
  calendrier: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.6" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
      <path d="M12 18v-3.6M12 14.4c-2.6 0-3.2-2-3.2-2.8 2.4 0 3.2 1.2 3.2 2.8ZM12 14.4c0-1.6.8-2.8 3.2-2.8 0 .8-.6 2.8-3.2 2.8Z" />
    </>
  ),
  /** Arbre : vue du potager */
  arbre: (
    <>
      <path d="M12 3.5c-3 0-5.5 2-5.5 4.8 0 .8.2 1.5.6 2.1-1.5.6-2.3 1.9-2.3 3.4 0 2.2 2 3.7 4.2 3.7h6c2.2 0 4.2-1.5 4.2-3.7 0-1.5-.8-2.8-2.3-3.4.4-.6.6-1.3.6-2.1 0-2.8-2.5-4.8-5.5-4.8Z" />
      <path d="M12 17.5v3.3M12 14.2l-2-2" />
    </>
  ),
  /** Feuille : zones */
  feuille: <path d="M5 19C4.5 10 9.5 4.5 19.5 4.5 20 14 15 19.5 5 19ZM5 19 14 10" />,
  /** Bac en bois : carrés */
  bac: (
    <>
      <path d="M3.5 10 9 6.5h11.5L15 10Z" />
      <path d="M3.5 10h11.5v8.5H3.5ZM15 10l5.5-3.5v8.5L15 18.5M3.5 14.2H15" />
    </>
  ),
  /** Arrosoir : irrigation */
  arrosoir: (
    <>
      <path d="M5 10h9.5l.8 8.5a1 1 0 0 1-1 1.1H5.2a1 1 0 0 1-1-1.1Z" />
      <path d="M14.8 13.4 20 8.2M19 7.2l2.4 2.4M5 11.5C2.7 11.5 2.7 17 5 17M19.6 13.5v.8M17.8 16v.8M21 16.2v.8" />
    </>
  ),
  /** Réglages : un soleil-rouage */
  reglages: (
    <>
      <circle cx="12" cy="12" r="3.3" />
      <path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3 18 18M6 18l1.7-1.7M16.3 7.7 18 6" />
    </>
  ),
  /** Ondes : connexion MQTT */
  ondes: <path d="M4.5 9.5a11 11 0 0 1 15 0M7.3 12.6a7 7 0 0 1 9.4 0M10 15.6a3 3 0 0 1 4 0M12 19.2v.01" />,
  /** Livre : sources botaniques */
  livre: <path d="M5 4.5h11a2.5 2.5 0 0 1 2.5 2.5v13H7.5A2.5 2.5 0 0 1 5 17.5ZM5 17.5A2.5 2.5 0 0 1 7.5 15h11" />,
  /** Personne : utilisateurs */
  personne: <path d="M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 20c.5-3.5 3.3-5.5 7-5.5s6.5 2 7 5.5" />,
  /** Plus : nouveau plant */
  plus: <path d="M12 5v14M5 12h14" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof DESSINS;

export default function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "plus" ? 2.4 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      {DESSINS[name]}
    </svg>
  );
}
