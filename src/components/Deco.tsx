/** Décors du menu : guirlande de vigne (haut) et clôture fleurie (bas). Pures images, sans interaction. */
export function Vigne() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-11 w-full" viewBox="0 0 262 46" preserveAspectRatio="none">
      <path d="M0 12Q22 30 44 14T88 14T132 14T176 14T220 14T262 12" fill="none" stroke="#5a8a2e" strokeWidth="3" />
      <g fill="#6fae3e" stroke="#3b7220" strokeWidth="1">
        {[22, 66, 110, 154, 198, 242].map((x, i) => <path key={x} d={`M${x} ${i % 2 ? 23 : 24}c-6 0-8-6-8-8 6 0 8 4 8 8Z`} />)}
      </g>
      <g fill="#e0402f"><circle cx="44" cy="25" r="3.5" /><circle cx="132" cy="25" r="3.5" /><circle cx="220" cy="25" r="3.5" /></g>
      <g fill="#f6c431"><circle cx="88" cy="26" r="3" /><circle cx="176" cy="26" r="3" /></g>
    </svg>
  );
}

export function Cloture() {
  return (
    <svg aria-hidden className="pointer-events-none h-24 w-full" viewBox="0 0 262 112" preserveAspectRatio="xMidYMax meet">
      <g fill="#7aa83a" stroke="#3b7220" strokeWidth="1">
        <path d="M10 112c0-30 4-50 8-62 3 14 3 40 3 62Z" /><path d="M240 112c0-26-3-44-6-54-3 12-3 34-3 54Z" /><path d="M60 112c0-14 2-24 5-32 3 8 3 20 3 32Z" />
      </g>
      <circle cx="18" cy="46" r="7" fill="#e0402f" /><circle cx="18" cy="46" r="2.5" fill="#f6c431" />
      <circle cx="234" cy="54" r="7" fill="#f08cae" /><circle cx="234" cy="54" r="2.5" fill="#f6c431" />
      <circle cx="65" cy="76" r="5.5" fill="#f6c431" /><circle cx="65" cy="76" r="2" fill="#7a4a1d" />
      <g fill="#c99562" stroke="#7a4f27" strokeWidth="1.5">
        {[92, 118, 144, 170, 196].map((x) => <path key={x} d={`M${x} 112V82l7-8 7 8v30Z`} />)}
      </g>
      <path d="M86 92h126M86 104h126" stroke="#8c5f33" strokeWidth="3" />
    </svg>
  );
}
