import { useEffect, useState } from "react";
import { NavLink, Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  BarChart3,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  LogOut,
  Menu,
  PiggyBank,
  Search,
  Settings as SettingsIcon,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const NAV = [
  { to: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutGrid },
  { to: "/transactions", label: "Transactions", short: "Ledger", icon: ArrowLeftRight },
  { to: "/salary", label: "Salary", short: "Salary", icon: BriefcaseBusiness },
  { to: "/budget", label: "Budget", short: "Budget", icon: PiggyBank },
  { to: "/goals", label: "Savings goals", short: "Goals", icon: Target },
  { to: "/reports", label: "Reports", short: "Reports", icon: BarChart3 },
  { to: "/settings", label: "Settings", short: "Settings", icon: SettingsIcon },
];

export default function AppShell() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  async function handleSignOut() {
    await signOut();
    navigate("/auth", { replace: true });
  }

  const navigation = (mobile = false) => (
    <nav className="flex flex-1 flex-col gap-1 px-2 py-4" aria-label="Main navigation">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          title={collapsed && !mobile ? label : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all ${
              isActive
                ? "bg-gold-500/[0.09] font-semibold text-gold-600 shadow-[inset_0_0_0_1px_rgb(var(--gold-500)/0.16)]"
                : "font-medium text-paper-400 hover:bg-ink-800 hover:text-paper-100"
            }`
          }
        >
          <Icon size={18} aria-hidden="true" />
          {(!collapsed || mobile) && <span>{label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-ink-950 text-paper-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-gold-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-950"
      >
        Skip to content
      </a>

      <aside
        className={`${collapsed ? "w-[76px]" : "w-64"} sticky top-0 hidden h-screen shrink-0 flex-col border-r border-ink-700 bg-ink-900 transition-all duration-200 md:flex`}
      >
        <div className="flex h-[68px] items-center border-b border-ink-700 px-5">
          <Logo to="/dashboard" compact={collapsed} />
        </div>
        {navigation()}
        <button
          onClick={() => setCollapsed((value) => !value)}
          className="m-3 flex items-center justify-center gap-2 rounded-xl border border-ink-700 bg-ink-800/50 py-2.5 text-xs font-medium text-paper-400 transition hover:bg-ink-800 hover:text-paper-100"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight size={14} /> : <><ChevronLeft size={14} /> Collapse</>}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[68px] items-center gap-2 border-b border-ink-700 bg-ink-950/85 px-4 backdrop-blur-xl sm:px-6">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl p-2 text-paper-400 transition hover:bg-ink-800 hover:text-paper-100 md:hidden"
            aria-label="Open navigation"
            aria-expanded={drawerOpen}
            aria-controls="mobile-navigation"
          >
            <Menu size={20} />
          </button>
          <div className="md:hidden">
            <Logo to="/dashboard" compact />
          </div>
          <div className="hidden font-display text-[17px] font-semibold tracking-[-0.01em] text-paper-100 md:block">
            {NAV.find((item) => location.pathname.startsWith(item.to))?.label || "Ledgerly"}
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                navigate(`/transactions?search=${encodeURIComponent(event.currentTarget.elements.search.value)}`);
              }}
              className="relative hidden lg:block"
              role="search"
            >
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-paper-600" aria-hidden="true" />
              <input
                name="search"
                aria-label="Search transactions"
                placeholder="Search transactions"
                className="h-10 w-60 rounded-xl border border-ink-700 bg-ink-900 pl-9 pr-3 text-[13px] text-paper-200 shadow-[0_1px_2px_rgba(11,30,21,0.04)] outline-none transition-colors placeholder:text-paper-600 focus:border-gold-500"
              />
            </form>

            <ThemeToggle />

            <div className="relative">
              <button
                onClick={() => setMenuOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl p-1.5 text-sm transition hover:bg-ink-800"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-500/15 font-display text-gold-400">
                    {(user?.displayName || "?")[0]?.toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[140px] truncate text-paper-200 sm:inline">{user?.displayName}</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-12 z-50 w-60 rounded-2xl border border-ink-700 bg-ink-900 p-1.5 shadow-[0_24px_60px_-20px_rgba(11,30,21,0.35)]" role="menu">
                  <div className="border-b border-ink-700/60 px-3 py-2">
                    <p className="truncate text-sm font-medium text-paper-100">{user?.displayName}</p>
                    <p className="truncate text-xs text-paper-400">{user?.email}</p>
                  </div>
                  <Link to="/settings" className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-paper-400 transition hover:bg-ink-800 hover:text-paper-100" role="menuitem">
                    <UserRound size={15} /> Settings
                  </Link>
                  <button onClick={handleSignOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-brick-400 transition hover:bg-ink-800" role="menuitem">
                    <LogOut size={15} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-10 lg:px-10">
          <div className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-7 border-t border-ink-700 bg-ink-900/92 px-1 pb-[env(safe-area-inset-bottom)] pt-1.5 shadow-[0_-12px_32px_-16px_rgba(11,30,21,0.25)] backdrop-blur-xl md:hidden"
        aria-label="Mobile navigation"
      >
        {NAV.map(({ to, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-1.5 text-[10px] font-medium ${isActive ? "bg-gold-500/[0.09] font-semibold text-gold-600" : "text-paper-400"}`
            }
          >
            <Icon size={18} aria-hidden="true" />
            <span className="w-full truncate text-center">{short}</span>
          </NavLink>
        ))}
      </nav>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button className="absolute inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} aria-label="Close navigation" />
          <aside id="mobile-navigation" className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-ink-700 bg-ink-900 shadow-2xl">
            <div className="flex h-[68px] items-center justify-between border-b border-ink-700 px-5">
              <Logo to="/dashboard" />
              <button onClick={() => setDrawerOpen(false)} className="rounded-xl p-2 text-paper-400 transition hover:bg-ink-800" aria-label="Close navigation">
                <X size={20} />
              </button>
            </div>
            {navigation(true)}
            <button onClick={handleSignOut} className="m-3 flex items-center gap-2 rounded-xl border border-ink-700/60 px-3 py-2.5 text-sm text-brick-400">
              <LogOut size={16} /> Sign out
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
