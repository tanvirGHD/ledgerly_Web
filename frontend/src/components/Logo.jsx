import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

/**
 * Ledgerly logo: three flat ledger lines on a deep-green tile — two white
 * entry lines and a shorter gold balance line. Deliberately simple and
 * geometric (no gradients, glow or shadows) so it reads as a plain,
 * human-designed mark and stays legible at favicon size.
 * Matches /favicon.svg exactly.
 */
export function LogoMark({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="14" fill="#065f42" />
      <rect x="17" y="17" width="30" height="6.5" rx="3.25" fill="#ffffff" />
      <rect x="17" y="28.75" width="21" height="6.5" rx="3.25" fill="#ffffff" />
      <rect x="17" y="40.5" width="13" height="6.5" rx="3.25" fill="#e3b341" />
    </svg>
  );
}

export default function Logo({ to = "/", compact = false, light = false }) {
  const { lang } = useLanguage();
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-[-0.02em] ${
        light ? "text-white" : "text-paper-100"
      }`}
      aria-label={lang === "bn" ? "লেজারলি হোম" : "Ledgerly home"}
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
