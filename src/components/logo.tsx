/**
 * Logo do Nurse Study: um estetoscópio cujas mangueiras formam um coração.
 * - As duas olivas (pontas que vão no ouvido) ficam no "vão" de cima do coração.
 * - As mangueiras descem e se encontram na ponta do coração.
 * - Dali sai o tubo até o diafragma (a peça redonda que encosta no paciente).
 */
import { useId } from "react";

export function LogoMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  // id único: o logo aparece mais de uma vez na página e cada cópia precisa do próprio degradê
  const grad = `ns-grad-${useId().replace(/:/g, "")}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role="img"
      aria-label="Logo Nurse Study"
    >
      <defs>
        <linearGradient id={grad} x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9b7cf0" />
          <stop offset="0.6" stopColor="#7a5bd6" />
          <stop offset="1" stopColor="#e27fae" />
        </linearGradient>
      </defs>
      {/* Mangueiras em forma de coração */}
      <path
        d="M27 15 C 21 6, 7 9, 8 21 C 9 32, 22 41, 31 49"
        stroke={`url(#${grad})`}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M37 15 C 43 6, 57 9, 56 21 C 55 32, 42 41, 33 49"
        stroke={`url(#${grad})`}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* Olivas */}
      <circle cx="27" cy="15" r="3" fill="#9b7cf0" />
      <circle cx="37" cy="15" r="3" fill="#9b7cf0" />
      {/* Tubo até o diafragma */}
      <path d="M32 50 C 33 57, 41 59, 46 55" stroke={`url(#${grad})`} strokeWidth="4" strokeLinecap="round" />
      {/* Diafragma */}
      <circle cx="50" cy="51" r="6.5" fill="#fff" stroke="#e27fae" strokeWidth="3.5" />
      <circle cx="50" cy="51" r="2.2" fill="#5fc9b8" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={compact ? 34 : 40} />
      <span className="leading-none">
        <span className="font-display text-[1.35rem] font-semibold tracking-tight text-ink">
          Nurse<span className="text-primary-text"> Study</span>
        </span>
        {!compact && (
          <span className="mt-1 block whitespace-nowrap text-[0.65rem] font-medium uppercase tracking-[0.12em] text-muted">
            sua parceira de estudos
          </span>
        )}
      </span>
    </span>
  );
}
