/** Logo: seringuinha de insulina fofa, de olhões brilhantes, com coraçõezinhos 💉💜 */
export function PenIcon({ size = 48, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g transform="translate(50 52) rotate(32) scale(.78) translate(-50 -50)">
        {/* êmbolo */}
        <rect x="45.5" y="-8" width="9" height="26" rx="3" fill="#ff8fb8" />
        <rect x="35" y="-12" width="30" height="7" rx="3.5" fill="#ff8fb8" />
        {/* abas */}
        <rect x="27" y="16" width="46" height="7" rx="3.5" fill="#9b7fe0" />
        {/* corpo */}
        <rect x="35" y="20" width="30" height="62" rx="9" fill="#7fe0d0" stroke="#2b3550" strokeWidth="2.5" />
        <rect x="37.5" y="58" width="25" height="21.5" rx="7" fill="#b39af0" opacity="0.85" />
        <g stroke="#2b3550" strokeWidth="2" strokeLinecap="round" opacity="0.5">
          <line x1="58" y1="28" x2="62" y2="28" />
          <line x1="56" y1="64" x2="62" y2="64" />
          <line x1="58" y1="70" x2="62" y2="70" />
          <line x1="56" y1="76" x2="62" y2="76" />
        </g>
        <rect x="39.5" y="25" width="3.5" height="14" rx="1.75" fill="#fff" opacity="0.7" />
        {/* carinha */}
        <circle cx="44" cy="44" r="4" fill="#2b3550" />
        <circle cx="45.5" cy="42.5" r="1.6" fill="#fff" />
        <circle cx="43" cy="45.5" r="0.8" fill="#fff" />
        <circle cx="56" cy="44" r="4" fill="#2b3550" />
        <circle cx="57.5" cy="42.5" r="1.6" fill="#fff" />
        <circle cx="55" cy="45.5" r="0.8" fill="#fff" />
        <path d="M46.5 50 q3.5 3.5 7 0" stroke="#2b3550" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <ellipse cx="41" cy="51" rx="3.2" ry="2.2" fill="#ff7fa8" opacity="0.8" />
        <ellipse cx="59" cy="51" rx="3.2" ry="2.2" fill="#ff7fa8" opacity="0.8" />
        {/* ponta laranja + agulha */}
        <path d="M42 81 h16 l-3.5 8 h-9 z" fill="#ff9d4d" stroke="#2b3550" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="48.7" y="89" width="2.6" height="15" rx="1.3" fill="#9aa6b8" />
      </g>
      {/* coraçõezinhos */}
      <path transform="translate(20 80) scale(.85)" d="M0 -3c2-4 9-3.4 9 1.6 0 4.4-5.8 7.6-9 10-3.2-2.4-9-5.6-9-10 0-5 7-5.6 9-1.6z" fill="#ff5c8a" />
      <path transform="translate(82 18) scale(.55)" d="M0 -3c2-4 9-3.4 9 1.6 0 4.4-5.8 7.6-9 10-3.2-2.4-9-5.6-9-10 0-5 7-5.6 9-1.6z" fill="#9b7fe0" />
    </svg>
  );
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2">
      <PenIcon size={size} />
      <span className="text-xl font-extrabold tracking-tight">
        <span className="text-aqua-strong">My</span> <span className="text-lilac-strong">Picadinha</span>
      </span>
    </div>
  );
}
