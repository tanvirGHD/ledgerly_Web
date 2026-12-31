import { Link } from "react-router-dom";
import { WalletCards } from "lucide-react";

export default function Logo({ to = "/", compact = false }) {
  return (
    <Link to={to} className="flex items-center gap-3 font-display text-xl font-semibold text-paper-100" aria-label="Ledgerly home">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold-500 to-sage-500 text-ink-950 shadow-lg shadow-gold-500/20">
        <WalletCards size={18} aria-hidden="true" />
      </span>
      {!compact && <span>Ledgerly</span>}
    </Link>
  );
}
