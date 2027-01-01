import { Link } from "react-router-dom";
import { ArrowLeft, LayoutGrid } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import Logo from "../components/Logo";

export default function NotFound() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-6 text-center text-paper-200">
      <div>
        <div className="mb-6 flex justify-center"><Logo compact /></div>
        <p className="font-display text-7xl font-bold text-gold-500">{(404).toLocaleString(locale)}</p>
        <h1 className="mt-4 font-display text-2xl font-semibold text-paper-100">{t("notFound.title")}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-paper-400">
          {t("notFound.body")}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            <ArrowLeft size={16} aria-hidden="true" /> {t("notFound.home")}
          </Link>
          {user && (
            <Link to="/dashboard" className="btn-secondary">
              <LayoutGrid size={16} aria-hidden="true" /> {t("nav.dashboard")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
