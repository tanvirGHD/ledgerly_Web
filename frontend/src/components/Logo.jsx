import { Link } from "react-router-dom";

/**
 * Ledgerly logo: an open ledger "L" whose baseline turns into a rising
 * growth line ending in a gold coin dot. Pure SVG so it stays crisp at
 * every size and matches /favicon.svg exactly.
 */
export function LogoMark({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_8px_20px_rgba(6,95,66,0.45)]"
    >
      <defs>
        <linearGradient id="ledgerly-mark" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0a7a54" />
          <stop offset="0.55" stopColor="#065f42" />
          <stop offset="1" stopColor="#032e20" />
        </linearGradient>
      </defs>
      <rect width="63" height="63" x="0.5" y="0.5" rx="15" fill="url(#ledgerly-mark)" stroke="rgba(255,255,255,0.16)" />
      <path d="M18 13v38h15" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 42l7-8 4.5 4.5L50 29" stroke="#f5d78e" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="29" r="3.4" fill="#f5d78e" />
    </svg>
  );
}

export default function Logo({ to = "/", compact = false, light = false }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-[-0.02em] ${
        light ? "text-white" : "text-paper-100"
      }`}
      aria-label="Ledgerly home"
    >
      <LogoMark />
      {!compact && (
        <span>
          Ledgerly<span className="text-gold-500">.</span>
        </span>
      )}
    </Link>
  );
}
