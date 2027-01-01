import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-ink-950 text-paper-400 font-display italic">
        {t("shell.openingLedger")}
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;
  return children;
}
