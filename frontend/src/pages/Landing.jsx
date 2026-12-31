import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  Download,
  PiggyBank,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";

const FEATURES = [
  {
    title: "Salary, handled properly",
    body: "Keep gross, bonus, deductions and net pay in one history, then post each month's salary into your ledger with one tap.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Budgets you can read",
    body: "Set an overall monthly limit or per-category limits and see exactly how much room is left before the month ends.",
    icon: PiggyBank,
  },
  {
    title: "Savings goals with progress",
    body: "Name a goal, set a target and deadline, add contributions as you save, and watch the progress bar move.",
    icon: Target,
  },
  {
    title: "Reports without spreadsheets",
    body: "Cash-flow trends, spending by category and range reports — plus CSV and full JSON export whenever you want your data.",
    icon: BarChart3,
  },
];

const HIGHLIGHTS = [
  "Private, account-scoped data",
  "Google or email sign-in",
  "Works on phone, tablet and desktop",
];

export default function Landing() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen overflow-hidden text-paper-200">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />
          <Link to="/auth" className="text-sm font-medium text-paper-300 transition hover:text-gold-400">
            Sign in
          </Link>
          <Link to="/auth?mode=signup" className="btn-primary !rounded-full">
            Get started <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8 lg:pb-16 lg:pt-12">
          <div className="rounded-[32px] border border-ink-700/60 bg-ink-900/75 p-5 shadow-[0_30px_80px_rgba(4,13,10,0.35)] backdrop-blur-sm sm:p-8 lg:p-10">
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="stagger">
                <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-gold-400">
                  Personal finance, rethought
                </p>
                <h1 className="max-w-xl font-display text-4xl font-bold leading-[1.05] text-paper-100 sm:text-5xl lg:text-6xl">
                  Clarity for your cash,
                  <span className="mt-2 block text-gold-500">without the overwhelm.</span>
                </h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-paper-400 sm:text-lg">
                  See every paycheck, payment and recurring cost in one organized place. Ledgerly
                  gives you a calmer way to plan spending, save intentionally, and understand where
                  your money actually goes.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Link to="/auth?mode=signup" className="btn-primary !rounded-full !px-6 !py-3.5">
                    Start managing money <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link to="/auth" className="btn-secondary !rounded-full !px-6 !py-3.5">
                    Sign in
                  </Link>
                </div>
                <ul className="mt-6 flex flex-wrap gap-3 text-sm text-paper-400">
                  {HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-center gap-2 rounded-full border border-ink-700 bg-ink-950/60 px-3 py-1.5">
                      <CheckCircle2 size={14} className="text-gold-500" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <PreviewCard />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24" aria-labelledby="features-heading">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-500">Everything in one place</p>
            <h2 id="features-heading" className="mt-3 font-display text-3xl font-semibold text-paper-100 sm:text-4xl">
              A calmer way to manage your money.
            </h2>
          </div>
          <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map(({ title, body, icon: Icon }, index) => (
              <article
                key={title}
                className="page-enter rounded-3xl border border-ink-700/70 bg-ink-900/70 p-5 shadow-[0_16px_44px_rgba(4,13,10,0.12)]"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-500/10 text-gold-500">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-paper-100">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-paper-400">{body}</p>
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-4 rounded-3xl border border-ink-700/70 bg-ink-900/70 p-6 sm:p-8 lg:grid-cols-3">
            <div className="flex gap-4">
              <ShieldCheck className="shrink-0 text-gold-500" size={24} aria-hidden="true" />
              <div>
                <h3 className="font-display font-semibold text-paper-100">Secure by design</h3>
                <p className="mt-1 text-sm leading-6 text-paper-400">
                  Sessions use httpOnly cookies, passwords are hashed, and changing your password signs out other devices.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <Download className="shrink-0 text-gold-500" size={24} aria-hidden="true" />
              <div>
                <h3 className="font-display font-semibold text-paper-100">Your data stays yours</h3>
                <p className="mt-1 text-sm leading-6 text-paper-400">
                  Export transactions as CSV or download everything as JSON at any time. Delete your account and data when you choose.
                </p>
              </div>
            </div>
            <div className="flex flex-col items-start justify-center gap-3">
              <p className="font-display text-xl font-semibold text-paper-100">Ready when you are.</p>
              <Link to="/auth?mode=signup" className="btn-primary !rounded-full">
                Create your account <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-700/60 pb-10 pt-6 text-center text-sm text-paper-600">
        Ledgerly — built for everyday money decisions.
      </footer>
    </div>
  );
}

function PreviewCard() {
  return (
    <div className="relative" aria-label="Illustrative preview of the Ledgerly dashboard">
      <div className="float-soft relative rounded-[28px] border border-ink-700 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-4 shadow-2xl shadow-black/25">
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-ink-700 bg-ink-950/60 px-4 py-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-paper-600">This month</p>
            <p className="mt-1 font-display text-lg font-semibold text-paper-100">Income, spending &amp; what's left</p>
          </div>
          <span className="rounded-full bg-gold-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-400">
            Preview
          </span>
        </div>

        <div className="space-y-3">
          {[
            { label: "Salary posted", detail: "Net pay added to this month", width: "82%", tone: "bg-gold-500" },
            { label: "Monthly budget", detail: "Spending tracked against your limit", width: "58%", tone: "bg-sage-500" },
            { label: "Savings goal", detail: "Contributions move you closer", width: "36%", tone: "bg-gold-400" },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-ink-700/80 bg-ink-950/60 px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium text-paper-100">{item.label}</p>
                <p className="text-xs text-paper-400">{item.detail}</p>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink-800" aria-hidden="true">
                <div className={`progress-animated h-full rounded-full ${item.tone}`} style={{ width: item.width }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-ink-700 bg-ink-950/60 p-4">
          <p className="mb-3 text-sm font-medium text-paper-200">Six-month cash flow</p>
          <div className="flex items-end gap-2" aria-hidden="true">
            {[24, 38, 52, 46, 66, 76].map((height, idx) => (
              <div
                key={height}
                className="flex-1 rounded-t-xl bg-gradient-to-t from-gold-600 to-gold-400/80"
                style={{ height: `${height}px`, opacity: idx % 2 === 0 ? 0.9 : 0.65 }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
