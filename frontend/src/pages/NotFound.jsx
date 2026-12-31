import { Link } from "react-router-dom";
import { ArrowLeft, LayoutGrid } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function NotFound() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-6 text-center text-paper-200">
      <div>
        <p className="font-display text-7xl font-bold text-gold-500">404</p>
        <h1 className="mt-4 font-display text-2xl font-semibold text-paper-100">This page is not in the ledger.</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-paper-400">
          The address may be outdated or the page may have moved.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            <ArrowLeft size={16} aria-hidden="true" /> Go home
          </Link>
          {user && (
            <Link to="/dashboard" className="btn-secondary">
              <LayoutGrid size={16} aria-hidden="true" /> Open dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
