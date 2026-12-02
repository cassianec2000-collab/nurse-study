/** Logo: canetinha aplicadora fofa com um coraçãozinho 💉💜 */
export function PenIcon({ size = 48, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g transform="rotate(-35 32 32)">
        {/* corpo da caneta */}
        <rect x="22" y="8" width="20" height="40" rx="10" fill="#7fd6c8" />
        <rect x="22" y="8" width="20" height="40" rx="10" fill="url(#mp-shine)" />
        {/* janelinha */}
        <rect x="27" y="20" width="10" height="12" rx="4" fill="#ffffff" opacity="0.85" />
        <circle cx="30" cy="25" r="1.4" fill="#2b3550" />
        <circle cx="34" cy="25" r="1.4" fill="#2b3550" />
        <path d="M29.6 28.2 q2.4 2 4.8 0" stroke="#2b3550" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <circle cx="27.6" cy="28" r="1.3" fill="#f6a5c0" opacity="0.9" />
        <circle cx="36.4" cy="28" r="1.3" fill="#f6a5c0" opacity="0.9" />
        {/* botão de cima e ponta */}
        <rect x="26" y="3" width="12" height="7" rx="3.5" fill="#b39af0" />
        <rect x="26" y="47" width="12" height="6" rx="2" fill="#b39af0" />
        <rect x="31" y="53" width="2" height="7" rx="1" fill="#9aa6b8" />
      </g>
      {/* coraçãozinho */}
      <path d="M47 9.5c1.6-3.2 6.6-2.6 6.6 1.3 0 3.4-4.4 5.9-6.6 7.6-2.2-1.7-6.6-4.2-6.6-7.6 0-3.9 5-4.5 6.6-1.3z" fill="#9b7fe0" />
      <defs>
        <linearGradient id="mp-shine" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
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
