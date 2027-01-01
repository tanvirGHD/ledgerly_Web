import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppShell from "./components/AppShell";
import ErrorBoundary from "./components/ErrorBoundary";

const Landing = lazy(() => import("./pages/Landing"));
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Salary = lazy(() => import("./pages/Salary"));
const Budget = lazy(() => import("./pages/Budget"));
const Goals = lazy(() => import("./pages/Goals"));
const Reports = lazy(() => import("./pages/Reports"));
const Settings = lazy(() => import("./pages/Settings"));
const Admin = lazy(() => import("./pages/Admin"));
const NotFound = lazy(() => import("./pages/NotFound"));

const LABEL_KEYS = {
  "/": null,
  "/auth": "common.signIn",
  "/dashboard": "nav.dashboard",
  "/transactions": "nav.transactions",
  "/salary": "nav.salary",
  "/budget": "nav.budget",
  "/goals": "nav.goals",
  "/reports": "nav.reports",
  "/settings": "nav.settings",
  "/admin": "nav.admin",
};

function RouteMeta() {
  const location = useLocation();
  const { t, lang } = useLanguage();
  useEffect(() => {
    const key = LABEL_KEYS[location.pathname];
    const label = key ? t(key) : location.pathname === "/" ? "Personal Finance" : t("notFound.title");
    document.title = `${label} | Ledgerly`;
  }, [location.pathname, lang, t]);
  return null;
}

function PageFallback() {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8" aria-busy="true" aria-label="Loading page">
      <div className="skeleton h-8 w-56 rounded" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton h-24 rounded-lg" />)}
      </div>
      <div className="skeleton h-72 rounded-lg" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <RouteMeta />
          <Toaster position="top-right" richColors closeButton />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/auth" element={<Auth />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/transactions" element={<Transactions />} />
                <Route path="/salary" element={<Salary />} />
                <Route path="/budget" element={<Budget />} />
                <Route path="/goals" element={<Goals />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/admin" element={<Admin />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
