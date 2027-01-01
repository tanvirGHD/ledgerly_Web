import { Link } from "react-router-dom";

export default function Logo({ to = "/", compact = false, light = false }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-[-0.02em] ${
        light ? "text-white" : "text-paper-100"
      }`}
      aria-label="Ledgerly home"
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] shadow-[0_8px_20px_-8px_rgba(6,95,66,0.7)]"
        style={{ background: "linear-gradient(140deg, #0a7a54 0%, #065f42 55%, #043d2b 100%)" }}
        aria-hidden="true"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 4.5v15" stroke="#a7f3d0" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M5 19.5h6" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M11.5 15.5 15 11l2.2 2.2L20.5 9" stroke="#f5d78e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && <span>Ledgerly</span>}
    </Link>
  );
}
