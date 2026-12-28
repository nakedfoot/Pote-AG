import type { ReactNode } from "react";
import type { TypePlante } from "@/lib/carres";
import type { MetricKey } from "@/lib/metrics";

/**
 * Icônes illustrées en couleur (grille 48 × 48) : menu, mesures et un dessin par type de plante.
 * Les couleurs sont fixes (ce sont des images, pas des pictogrammes) : elles restent lisibles en clair comme en sombre.
 */
const C = {
  vertF: "#3b7220", vert: "#5ea23a", vertC: "#78b94a", bois: "#c4915a", boisF: "#7a4f27", rouge: "#e2432f", rougeF: "#a82a1b",
  orange: "#f28c28", orangeF: "#b9560f", jaune: "#f6c431", bleu: "#4c9ad8", bleuF: "#2f6fa5", terre: "#6b4a2b",
};

/** Petite aiguille de feuillage : tige + feuilles, pour les herbes aromatiques. */
function Brin({ forme, c1, c2 }: { forme: "aiguille" | "rond" | "frise" | "large" | "pointu"; c1: string; c2: string }) {
  const paires = [14, 22, 30];
  const feuille = (x: number, y: number, sens: 1 | -1) => {
    switch (forme) {
      case "aiguille":
        return <path d={`M24 ${y + 2} L${24 + sens * 15} ${y - 5}`} stroke={c1} strokeWidth="3" strokeLinecap="round" />;
      case "rond":
        return <circle cx={24 + sens * 7} cy={y} r="4.4" fill={c1} stroke={c2} strokeWidth="1.2" />;
      case "frise":
        return (
          <g fill={c1} stroke={c2} strokeWidth="1.2">
            <circle cx={24 + sens * 6} cy={y} r="3.4" /><circle cx={24 + sens * 11} cy={y - 3} r="3.1" /><circle cx={24 + sens * 12} cy={y + 2} r="3.1" />
          </g>
        );
      case "large":
        return <ellipse cx={24 + sens * 8.5} cy={y} rx="8" ry="5" transform={`rotate(${sens * -22} ${24 + sens * 8.5} ${y})`} fill={c1} stroke={c2} strokeWidth="1.3" />;
      default:
        return <path d={`M24 ${y + 3}C${24 + sens * 8} ${y + 2} ${24 + sens * 13} ${y - 3} ${24 + sens * 15} ${y - 8}C${24 + sens * 7} ${y - 8} ${24 + sens * 3} ${y - 4} 24 ${y + 3}Z`} fill={c1} stroke={c2} strokeWidth="1.2" strokeLinejoin="round" />;
    }
  };
  return (
    <>
      <path d="M24 44V8" stroke={c2} strokeWidth="2.4" strokeLinecap="round" />
      {paires.map((y) => (
        <g key={y}>{feuille(24, y, 1)}{feuille(24, y + 4, -1)}</g>
      ))}
      <ellipse cx="24" cy="46" rx="9" ry="1.8" fill={C.terre} opacity=".4" />
    </>
  );
}

const PETALES = Array.from({ length: 8 }, (_, k) => k * 45);

const DESSINS = {
  // ---------- Menu ----------
  tournesol: (
    <>
      <g fill={C.jaune} stroke="#d99a12" strokeWidth="1.2">
        {PETALES.map((a) => <ellipse key={a} cx="24" cy="9" rx="4.2" ry="7.5" transform={`rotate(${a} 24 24)`} />)}
      </g>
      <circle cx="24" cy="24" r="9" fill="#7a4a1d" stroke="#4e2e10" strokeWidth="1.5" />
      <g fill="#a8702f"><circle cx="21" cy="21" r="1.3" /><circle cx="27" cy="21" r="1.3" /><circle cx="24" cy="25" r="1.3" /><circle cx="20" cy="27" r="1.3" /><circle cx="28" cy="27" r="1.3" /></g>
    </>
  ),
  maison: (
    <>
      <rect x="33" y="9" width="5" height="10" fill="#9c4a35" />
      <rect x="10" y="22" width="28" height="20" rx="2" fill="#f6e3b4" stroke="#b58b4c" strokeWidth="1.6" />
      <path d="M5 25 24 8l19 17Z" fill="#d0583e" stroke="#9c3a26" strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="20" y="29" width="9" height="13" rx="2" fill="#8a5a2b" stroke="#5e3b17" strokeWidth="1.4" />
      <circle cx="27" cy="36" r="1" fill={C.jaune} />
      <rect x="12.5" y="27" width="6" height="6" rx="1" fill="#8fc5e6" stroke="#5e3b17" strokeWidth="1.2" />
      <rect x="30.5" y="27" width="5" height="6" rx="1" fill="#8fc5e6" stroke="#5e3b17" strokeWidth="1.2" />
    </>
  ),
  calendrier: (
    <>
      <rect x="6" y="9" width="36" height="33" rx="5" fill="#fffaf0" stroke="#a98a52" strokeWidth="1.8" />
      <path d="M6 14a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v6H6Z" fill="#d9644a" stroke="#a8432d" strokeWidth="1.6" />
      <rect x="13" y="4" width="4" height="9" rx="2" fill="#7a5a30" />
      <rect x="31" y="4" width="4" height="9" rx="2" fill="#7a5a30" />
      <path d="M24 38V30" stroke={C.vertF} strokeWidth="2" strokeLinecap="round" />
      <path d="M24 31c-6 0-7-5-7-6 5 0 7 2.5 7 6ZM24 31c0-4 2-6 7-6 0 1-1 6-7 6Z" fill="#6fae3e" stroke={C.vertF} strokeWidth="1.3" strokeLinejoin="round" />
    </>
  ),
  arbre: (
    <>
      <path d="M21 28h6l1 15H20Z" fill="#9a6a38" stroke="#6b4421" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="16" cy="22" r="9" fill={C.vert} stroke={C.vertF} strokeWidth="1.5" />
      <circle cx="32" cy="22" r="9" fill={C.vert} stroke={C.vertF} strokeWidth="1.5" />
      <circle cx="24" cy="14" r="10" fill="#76b84a" stroke={C.vertF} strokeWidth="1.5" />
      <circle cx="24" cy="24" r="8" fill="#68ab42" />
      <g fill="#e0402f"><circle cx="18" cy="21" r="2.2" /><circle cx="30" cy="17" r="2.2" /><circle cx="27" cy="27" r="2.2" /><circle cx="22" cy="12" r="2.2" /></g>
    </>
  ),
  zone: (
    <>
      <path d="M24 44c-1-9-1-18 0-30" stroke={C.vertF} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M24 24C12 24 8 15 8 8c10 0 16 6 16 16Z" fill={C.vertC} stroke={C.vertF} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M24 30c10 0 16-6 16-14-10 0-16 5-16 14Z" fill={C.vert} stroke={C.vertF} strokeWidth="1.6" strokeLinejoin="round" />
      <ellipse cx="24" cy="44" rx="13" ry="2.6" fill={C.boisF} opacity=".55" />
    </>
  ),
  bac: (
    <>
      <path d="M7 18h34v22H7Z" fill={C.bois} stroke={C.boisF} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M7 25.5h34M7 33h34" stroke={C.boisF} strokeWidth="1.4" />
      <path d="M7 18l4-5h26l4 5Z" fill={C.terre} stroke="#4a3017" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M15 14V8M24 14V5M33 14V8" stroke={C.vertF} strokeWidth="1.8" strokeLinecap="round" />
      <g fill="#6fae3e" stroke={C.vertF} strokeWidth="1.2">
        <path d="M15 9c-4 0-5-3-5-4 4 0 5 2 5 4ZM15 9c0-3 1-4 5-4 0 1-1 4-5 4Z" />
        <path d="M24 6c-4 0-5-3-5-4 4 0 5 2 5 4ZM24 6c0-3 1-4 5-4 0 1-1 4-5 4Z" />
        <path d="M33 9c-4 0-5-3-5-4 4 0 5 2 5 4ZM33 9c0-3 1-4 5-4 0 1-1 4-5 4Z" />
      </g>
    </>
  ),
  arrosoir: (
    <>
      <path d="M33 22 44 11" stroke={C.bleuF} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M41 7l6 6-3 3-6-6Z" fill="#6fb2e0" stroke={C.bleuF} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8 18h25l2 21a3 3 0 0 1-3 3.3H9a3 3 0 0 1-3-3.3Z" fill={C.bleu} stroke={C.bleuF} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M8 18c-7 0-7 14 0 14" fill="none" stroke={C.bleuF} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M12 24h19" stroke="#9fd0f2" strokeWidth="2.4" strokeLinecap="round" />
      <g fill="#8ac7f0" stroke={C.bleuF} strokeWidth="1"><path d="M43 21c-2 3-2 4.5 0 4.5s2-1.5 0-4.5Z" /><path d="M38 26c-2 3-2 4.5 0 4.5s2-1.5 0-4.5Z" /><path d="M45 31c-2 3-2 4.5 0 4.5s2-1.5 0-4.5Z" /></g>
    </>
  ),
  reglages: (
    <>
      <circle cx="24" cy="24" r="12" fill="#d8c48e" stroke="#8a7a52" strokeWidth="1.6" />
      <path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M10.5 37.5l3.5-3.5M34 14l3.5-3.5" stroke="#8a7a52" strokeWidth="5" strokeLinecap="round" />
      <circle cx="24" cy="24" r="5" fill="#fffaf0" stroke="#8a7a52" strokeWidth="1.6" />
    </>
  ),
  ondes: (
    <>
      <path d="M6 19a26 26 0 0 1 36 0M12 26a17 17 0 0 1 24 0M18 33a8 8 0 0 1 12 0" fill="none" stroke="#3c8dbc" strokeWidth="4" strokeLinecap="round" />
      <circle cx="24" cy="40" r="3.6" fill="#e0742f" />
    </>
  ),
  livre: (
    <>
      <path d="M10 7h26a4 4 0 0 1 4 4v30H14a4 4 0 0 1-4-4Z" fill="#6aa84f" stroke={C.vertF} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M14 36h26v5H14a4 4 0 0 1 0-8" fill="#fffaf0" stroke={C.vertF} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M24 24c-5 0-6-4-6-5 4 0 6 2 6 5ZM24 24c0-4 2-6 6-6 0 1-1 6-6 6Z" fill="#fffaf0" stroke="#fffaf0" strokeWidth="1" />
    </>
  ),
  personne: (
    <>
      <circle cx="24" cy="16" r="8.5" fill="#f2c9a0" stroke="#b27e4b" strokeWidth="1.6" />
      <path d="M14 18c0-8 6-11 11-11s9 3 9 9c-3-3-8-4-12-4s-6 2-8 6Z" fill="#7a4a2a" />
      <path d="M8 43c1-10 7-15 16-15s15 5 16 15Z" fill="#6aa84f" stroke={C.vertF} strokeWidth="1.6" strokeLinejoin="round" />
    </>
  ),
  plus: <path d="M24 11v26M11 24h26" stroke="#fffaf0" strokeWidth="6" strokeLinecap="round" />,

  // ---------- Mesures et indicateurs ----------
  goutte: (
    <>
      <path d="M24 5C16 16 10 22 10 30a14 14 0 0 0 28 0c0-8-6-14-14-25Z" fill="#59a9e3" stroke={C.bleuF} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M17 31a7 7 0 0 0 6 7" fill="none" stroke="#bfe3fa" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  thermometre: (
    <>
      <rect x="19" y="5" width="10" height="28" rx="5" fill="#fffaf0" stroke="#a8432d" strokeWidth="1.8" />
      <circle cx="24" cy="36" r="8" fill="#e2432f" stroke="#a82a1b" strokeWidth="1.8" />
      <rect x="22" y="16" width="4" height="20" rx="2" fill="#e2432f" />
      <path d="M32 11h5M32 17h4M32 23h5" stroke="#a8432d" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  soleil: (
    <>
      <circle cx="24" cy="24" r="9" fill={C.jaune} stroke="#d99a12" strokeWidth="1.6" />
      <path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M9.9 38.1l4.2-4.2M33.9 14.1l4.2-4.2" stroke="#f0a91a" strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  nuage: (
    <>
      <path d="M13 36a8 8 0 0 1-1-15.900A10 10 0 0 1 31 17a9 9 0 0 1 4 17.600V36Z" fill="#dbe9f4" stroke="#7a9db8" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M17 41v3M24 41v3M31 41v3" stroke={C.bleu} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  batterie: (
    <>
      <rect x="6" y="14" width="33" height="20" rx="4" fill="#fffaf0" stroke="#6b7a3a" strokeWidth="2" />
      <rect x="40" y="20" width="4" height="8" rx="1.500" fill="#6b7a3a" />
      <rect x="10" y="18" width="18" height="12" rx="2" fill="#78b94a" />
    </>
  ),
  alerte: (
    <>
      <path d="M24 6 43 40H5Z" fill={C.jaune} stroke="#c98a0d" strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 19v10" stroke="#5a3a0a" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="24" cy="34" r="2" fill="#5a3a0a" />
    </>
  ),

  // ---------- Plantes (un dessin par type) ----------
  herbacee: (
    <>
      <path d="M24 42c-14 0-19-10-18-18 7 0 12 3 14 8 0-8-4-14-3-24 6 4 9 12 7 22 2-5 7-8 15-8 1 9-4 20-15 20Z" fill="#7bc04c" stroke={C.vertF} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M24 42c0-10-1-18-3-26M24 42c3-7 8-13 14-16M24 42c-3-6-9-10-15-11" stroke="#3f8a24" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </>
  ),
  fleur: (
    <>
      <path d="M24 46V28" stroke={C.vertF} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 40c-7 0-10-4-10-6 6 0 10 2 10 6Z" fill="#6fae3e" stroke={C.vertF} strokeWidth="1.2" />
      <g fill="#fffaf0" stroke="#d9b8c8" strokeWidth="1.2">
        {PETALES.map((a) => <ellipse key={a} cx="24" cy="10.500" rx="3.600" ry="6" transform={`rotate(${a} 24 19)`} />)}
      </g>
      <circle cx="24" cy="19" r="5" fill={C.jaune} stroke="#d99a12" strokeWidth="1.4" />
    </>
  ),
  arbuste: (
    <>
      <path d="M24 46V33" stroke="#7a4f27" strokeWidth="3" strokeLinecap="round" />
      <circle cx="14" cy="28" r="9" fill={C.vert} stroke={C.vertF} strokeWidth="1.5" />
      <circle cx="34" cy="28" r="9" fill={C.vert} stroke={C.vertF} strokeWidth="1.5" />
      <circle cx="24" cy="19" r="11" fill="#76b84a" stroke={C.vertF} strokeWidth="1.5" />
      <g fill="#8a6fe0"><circle cx="19" cy="17" r="2.400" /><circle cx="29" cy="21" r="2.400" /><circle cx="14" cy="28" r="2.400" /><circle cx="33" cy="30" r="2.400" /><circle cx="24" cy="27" r="2.400" /></g>
    </>
  ),
  grimpante: (
    <>
      <path d="M24 3c0 4-1 6-1 8" stroke="#6b4a2b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M23 10c6-5 14-4 16 1-6 3-12 3-16-1Z" fill="#78b94a" stroke={C.vertF} strokeWidth="1.4" strokeLinejoin="round" />
      <g fill="#7a4fb8" stroke="#4e2f82" strokeWidth="1.2">
        <circle cx="17" cy="17" r="4.500" /><circle cx="26" cy="17" r="4.500" /><circle cx="34" cy="18" r="4.500" /><circle cx="21" cy="25" r="4.500" /><circle cx="30" cy="26" r="4.500" /><circle cx="25" cy="33" r="4.500" /><circle cx="25" cy="41" r="4" />
      </g>
      <g fill="#c9b3f0"><circle cx="15.500" cy="15.500" r="1.300" /><circle cx="24.500" cy="15.500" r="1.300" /><circle cx="19.500" cy="23.500" r="1.300" /></g>
    </>
  ),
  fraisier: (
    <>
      <path d="M24 44C12 36 8 25 9 20c1-6 8-8 15-5 7-3 14-1 15 5 1 5-3 16-15 24Z" fill="#e0233e" stroke="#a3122a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M24 15c-3-3-7-3-9-2 2 3 6 5 9 2Zm0 0c3-3 7-3 9-2-2 3-6 5-9 2ZM24 15l-1-6" fill="#5fa332" stroke={C.vertF} strokeWidth="1.4" strokeLinejoin="round" />
      <g fill="#ffe08a"><ellipse cx="17" cy="23" rx="1" ry="1.600" /><ellipse cx="25" cy="25" rx="1" ry="1.600" /><ellipse cx="32" cy="22" rx="1" ry="1.600" /><ellipse cx="20" cy="31" rx="1" ry="1.600" /><ellipse cx="28" cy="33" rx="1" ry="1.600" /><ellipse cx="24" cy="38" rx="1" ry="1.600" /></g>
    </>
  ),
  oignon: (
    <>
      <path d="M24 4c1 6-1 9-2 12M24 4c4 3 6 8 5 13" stroke={C.vertC} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M24 14c10 6 15 12 15 19 0 6-7 10-15 10S9 39 9 33c0-7 5-13 15-19Z" fill="#e9c7e8" stroke="#a46aa4" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M24 16c-5 7-6 17-4 27M24 16c5 7 6 17 4 27" stroke="#c597c4" strokeWidth="1.5" fill="none" />
      <path d="M20 43l-2 3M24 43v3.500M28 43l2 3" stroke="#a46aa4" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
  ciboulette: (
    <>
      <path d="M12 44c0-14 1-24 3-34M18 44c0-12 1-20 2-28M24 44V12M30 44c0-12-1-20-2-28M36 44c0-14-1-24-3-34" stroke={C.vert} strokeWidth="3" fill="none" strokeLinecap="round" />
      <g fill="#c58ad8" stroke="#8a4fa4" strokeWidth="1.2"><circle cx="24" cy="9" r="6" /><circle cx="20" cy="7" r="2.300" /><circle cx="28" cy="7" r="2.300" /><circle cx="24" cy="13" r="2.300" /></g>
      <ellipse cx="24" cy="46" rx="14" ry="1.800" fill={C.terre} opacity=".4" />
    </>
  ),
  romarin: <Brin forme="aiguille" c1="#4f8f5a" c2="#2f6a3e" />,
  thym: <Brin forme="rond" c1="#8cbf5a" c2="#4a7a2a" />,
  persil: <Brin forme="frise" c1="#6fb84a" c2="#3b7220" />,
  estragon: <Brin forme="large" c1="#5fb04a" c2="#2f7a2a" />,
  laurier: <Brin forme="pointu" c1="#3f8a4a" c2="#245a30" />,
  carotte: (
    <>
      <path d="M31 15c7 6 1 20-19 28-2-13 5-23 19-28Z" fill={C.orange} stroke={C.orangeF} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M30 18l-5 2M26 26l-5 2M20 33l-4 1.6" stroke="#c4650f" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M31 15c-3-8 0-11 3-12 1 5 0 9-3 12ZM32 16c5-6 10-6 13-5-3 5-8 7-13 5ZM30 17c-5-6-9-6-12-5 3 5 8 7 12 5Z" fill="#5fa332" stroke="#3b7220" strokeWidth="1.4" strokeLinejoin="round" />
    </>
  ),
  pomme_de_terre: (
    <>
      <path d="M10 26c-2-9 6-15 15-15 10 0 17 6 14 16-3 10-13 15-21 12-5-2-7-6-8-13Z" fill="#d8aa62" stroke="#8a6224" strokeWidth="1.7" strokeLinejoin="round" />
      <g fill="#9a6e2c"><circle cx="19" cy="22" r="1.800" /><circle cx="29" cy="27" r="1.800" /><circle cx="22" cy="33" r="1.800" /><circle cx="32" cy="18" r="1.600" /></g>
      <path d="M15 17c3-3 7-4 11-4" stroke="#efce8c" strokeWidth="2.400" strokeLinecap="round" fill="none" />
    </>
  ),
  tomate: (
    <>
      <circle cx="24" cy="28" r="15" fill={C.rouge} stroke={C.rougeF} strokeWidth="1.7" />
      <path d="M24 13l-5 4 5-1 5 1ZM24 13l-7 1 5 3M24 13l7 1-5 3" fill="#4f9a2e" stroke="#2f6e18" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M24 13c0-3 1-5 3-6" stroke={C.vertF} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M15 24c1-3 3-5 6-6" stroke="#ff9a88" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </>
  ),
  courgette: (
    <>
      <path d="M36 8c4 1 6 5 4 9L16 42c-3 3-9 0-9-5 0-2 1-3 2-4Z" fill="#4f9a3a" stroke="#2f6e22" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M14 36 33 15M10 33 30 12" stroke="#8fcf6a" strokeWidth="2" strokeLinecap="round" opacity=".8" />
      <path d="M36 8c1-3 3-5 6-5M36 8l5 3" stroke="#6b4a2b" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  melon: (
    <>
      <circle cx="24" cy="26" r="16" fill="#f0b43a" stroke="#b97d12" strokeWidth="1.7" />
      <path d="M24 10c-6 5-8 11-8 16s2 11 8 16M24 10c6 5 8 11 8 16s-2 11-8 16M24 10v32" stroke="#d98f1b" strokeWidth="1.600" fill="none" />
      <path d="M24 10c0-3 1-5 3-6M24 9l5-3" stroke={C.vertF} strokeWidth="2.600" strokeLinecap="round" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof DESSINS;
export const estIcone = (v: string): v is IconName => v in DESSINS;

export default function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden className={`shrink-0 ${className}`}>
      {DESSINS[name]}
    </svg>
  );
}

/** Couleurs du bandeau de la vignette d'un plant, selon son type (clair, foncé). */
export const COULEURS_TYPE: Record<TypePlante, [string, string]> = {
  herbacee: ["#78b94a", "#4a7a2a"], fleur: ["#f08cae", "#c4527a"], arbuste: ["#7f92e6", "#4a5fb8"], arbre: ["#5ea23a", "#3b6f22"],
  grimpante: ["#9a72d6", "#6a46a8"], fraisier: ["#e8465c", "#b01a35"], oignon: ["#c58ad8", "#8a4fa4"], ciboulette: ["#7fb85a", "#7a4fa4"],
  romarin: ["#5a9a6a", "#2f6a3e"], thym: ["#8cbf5a", "#4a7a2a"], persil: ["#6fb84a", "#3b7220"], estragon: ["#5fb04a", "#2f7a2a"],
  laurier: ["#3f8a4a", "#245a30"], carotte: ["#f28c28", "#b9560f"], pomme_de_terre: ["#d8aa62", "#8a6224"], tomate: ["#e2432f", "#a82a1b"],
  courgette: ["#4f9a3a", "#2f6e22"], melon: ["#f0b43a", "#b97d12"],
};

/** Dessin d'un plant selon son type (vignettes, étiquettes de carré). */
export function PlantIcon({ type, className = "h-16 w-16" }: { type: TypePlante; className?: string }) {
  return <Icon name={type} className={className} />;
}

/** Icône de chaque mesure de capteur. */
export const ICONE_METRIQUE: Record<MetricKey, IconName> = {
  temp_air: "thermometre", hum_air: "nuage", hum_sol: "goutte", ec: "zone", lux: "soleil",
};
