/* Original artwork, drawn in SVG: the "agents" that stand in for players, and the backdrop. */
const INK = "#1b1145";

const HATS = [
  // fedora
  <g key="h"><path d="M24 34q2-24 26-24t26 24z" fill="#3a2a86" /><rect x="24" y="28" width="52" height="7" fill="#ff3d7f" /><ellipse cx="50" cy="36" rx="40" ry="6" fill="#2a1d63" /></g>,
  // beanie
  <g key="h"><path d="M22 40q0-30 28-30t28 30z" fill="#ff3d7f" /><rect x="21" y="34" width="58" height="10" rx="5" fill="#c41d5c" /><circle cx="50" cy="10" r="7" fill="#f6eedc" /></g>,
  // cap
  <g key="h"><path d="M23 38q2-26 27-26t27 26z" fill="#1f8f9b" /><path d="M60 33q30-3 33 8l-33-1z" fill="#14707a" /></g>,
  // top hat
  <g key="h"><rect x="31" y="3" width="38" height="31" rx="4" fill="#20143f" /><rect x="31" y="24" width="38" height="7" fill="#ffc145" /><rect x="19" y="32" width="62" height="7" rx="3.5" fill="#20143f" /></g>,
  // crown
  <path key="h" d="M27 36l-3-25 14 12 12-18 12 18 14-12-3 25z" fill="#ffc145" stroke={INK} strokeWidth="3" strokeLinejoin="round" />,
  // headphones
  <g key="h"><path d="M19 56q-2-42 31-42t31 42" fill="none" stroke="#20143f" strokeWidth="7" /><rect x="11" y="46" width="15" height="24" rx="7" fill="#ff3d7f" /><rect x="74" y="46" width="15" height="24" rx="7" fill="#ff3d7f" /></g>,
];

const EYES = [
  // shades
  <g key="e" fill={INK}><path d="M27 48h20v6q-2 9-10 9t-10-9zM53 48h20v6q-2 9-10 9t-10-9z" /><rect x="45" y="49" width="10" height="3" /><path d="M31 51h7l-7 7z" fill="#fff" opacity=".45" /></g>,
  // round glasses
  <g key="e" fill="#fff" stroke={INK} strokeWidth="3"><circle cx="38" cy="54" r="9" /><circle cx="62" cy="54" r="9" /><path d="M47 54h6" /><g fill={INK} stroke="none"><circle cx="39" cy="55" r="3.5" /><circle cx="61" cy="55" r="3.5" /></g></g>,
  // bandit mask
  <g key="e"><path d="M21 49q29-10 58 0-2 16-17 15-8 0-12-6-4 6-12 6-15 1-17-15z" fill={INK} /><circle cx="37" cy="54" r="4" fill="#fff" /><circle cx="63" cy="54" r="4" fill="#fff" /></g>,
  // side-eye
  <g key="e"><ellipse cx="38" cy="54" rx="8" ry="6" fill="#fff" /><ellipse cx="62" cy="54" rx="8" ry="6" fill="#fff" /><circle cx="42" cy="55" r="3.5" fill={INK} /><circle cx="66" cy="55" r="3.5" fill={INK} /><path d="M29 45l17 4M71 45l-17 4" stroke={INK} strokeWidth="3" strokeLinecap="round" /></g>,
  // monocle
  <g key="e"><circle cx="38" cy="54" r="4" fill={INK} /><circle cx="62" cy="54" r="9" fill="#fff6" stroke="#ffc145" strokeWidth="3" /><circle cx="62" cy="54" r="4" fill={INK} /><path d="M70 59q6 12 2 24" fill="none" stroke="#ffc145" strokeWidth="1.5" /></g>,
];

const MOUTHS = [
  <path key="m" d="M40 73q10 9 20 0" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />,
  <path key="m" d="M41 75q9 2 19-5" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />,
  <path key="m" d="M50 71q-7-6-17 3 10 5 17-1 7 6 17 1-10-9-17-3z" fill={INK} />,
  <ellipse key="m" cx="50" cy="75" rx="5" ry="6" fill={INK} />,
];

/** n picks the outfit; 12 players all get a different one. */
export function Agent({ n, color, className }: { n: number; color: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="50" r="50" fill={color} />
      <circle cx="50" cy="60" r="31" fill="#ffe3c4" />
      {EYES[n % EYES.length]}
      {MOUTHS[n % MOUTHS.length]}
      {HATS[n % HATS.length]}
    </svg>
  );
}

const DRIFT = ["?", "♠", "?", "◆", "?", "♣", "♥", "?", "◆", "?"];

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden>
      <div className="beam" />
      {DRIFT.map((c, i) => (
        <span key={i} style={{ left: `${(i * 37 + 5) % 96}%`, fontSize: 18 + ((i * 13) % 34), animationDuration: `${18 + ((i * 7) % 17)}s`, animationDelay: `${-i * 3.3}s` }}>{c}</span>
      ))}
    </div>
  );
}
