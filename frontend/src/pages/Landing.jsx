import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  Download,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";

const FEATURES = [
  {
    title: "Salary, handled properly",
    body: "Gross, bonus, deductions and net pay in one history — then post each month's salary into your ledger with a single tap.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Budgets you can actually read",
    body: "An overall monthly limit or per-category limits, with exactly how much room is left before the month ends.",
    icon: PiggyBank,
  },
  {
    title: "Savings goals with momentum",
    body: "Name a goal, set a target and deadline, add contributions as you save, and watch the progress move.",
    icon: Target,
  },
  {
    title: "Reports, not spreadsheets",
    body: "Cash-flow trends, spending by category and range reports — plus CSV and full JSON export whenever you want your data.",
    icon: BarChart3,
  },
];

export default function Landing() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen overflow-hidden bg-ink-950 text-paper-200">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[640px] overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-[-320px] h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-emerald-400/[0.13] blur-[120px]" />
        <div className="absolute right-[8%] top-24 h-64 w-64 rounded-full bg-amber-300/[0.10] blur-[90px]" />
      </div>

      <header className="sticky top-0 z-40 border-b border-ink-700/70 bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm font-medium text-paper-400 md:flex" aria-label="Landing">
            <a href="#features" className="transition hover:text-paper-100">Features</a>
            <a href="#security" className="transition hover:text-paper-100">Security</a>
            <a href="#preview" className="transition hover:text-paper-100">Preview</a>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <ThemeToggle />
            <Link to="/auth" className="btn-ghost hidden !h-10 whitespace-nowrap sm:inline-flex">Sign in</Link>
            <Link to="/auth?mode=signup" className="btn-primary !h-10 whitespace-nowrap !px-4">
              Get started <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-14 pt-16 text-center sm:px-6 sm:pt-24 lg:px-8">
          <div className="stagger mx-auto max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900 px-3.5 py-1.5 text-[13px] font-medium text-paper-400 shadow-[0_1px_2px_rgba(11,30,21,0.05)]">
              <Sparkles size={14} className="text-gold-500" aria-hidden="true" />
              Personal finance, rethought
            </p>
            <h1 className="mt-7 font-display text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] text-paper-100 sm:text-6xl lg:text-[72px]">
              Clarity for your cash,
              <br />
              without the <span className="font-serif-accent text-gold-500">overwhelm.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-paper-400 sm:text-lg sm:leading-8">
              Every paycheck, payment and recurring cost in one organized place — so you can
              plan spending, save intentionally, and always know where your money goes.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/auth?mode=signup" className="btn-primary !h-[52px] w-full !px-7 !text-[15px] sm:w-auto">
                Start managing money <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/auth" className="btn-secondary !h-[52px] w-full !px-7 !text-[15px] sm:w-auto">
                Sign in
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-paper-400">
              {["Private, account-scoped data", "Google or email sign-in", "Phone, tablet & desktop"].map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <Check size={15} className="text-gold-500" aria-hidden="true" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <DashboardPreview />
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28" aria-labelledby="features-heading">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-500">Everything in one place</p>
            <h2 id="features-heading" className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] text-paper-100 sm:text-[40px] sm:leading-[1.1]">
              A calmer way to manage <span className="font-serif-accent text-gold-500">your money.</span>
            </h2>
            <p className="mt-4 text-base leading-7 text-paper-400">
              Built around the monthly rhythm of real life — salary in, bills out, goals growing.
            </p>
          </div>

          <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map(({ title, body, icon: Icon }) => (
              <article
                key={title}
                className="surface-elevated interactive-surface group rounded-3xl border border-ink-700 bg-ink-900 p-6"
              >
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-500/[0.08] text-gold-500 ring-1 ring-gold-500/15 transition group-hover:bg-gold-500 group-hover:text-white">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <h3 className="font-display text-[17px] font-semibold tracking-[-0.01em] text-paper-100">{title}</h3>
                <p className="mt-2.5 text-sm leading-6 text-paper-400">{body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Security band */}
        <section id="security" className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28">
          <div className="relative overflow-hidden rounded-[32px] shadow-[0_40px_90px_-32px_rgba(3,19,12,0.65)]">
            <img src="/ledger-art.svg" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_68%]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#03130c]/88 via-[#03130c]/55 to-transparent" />
            <div className="relative grid gap-10 p-8 sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:p-16">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-emerald-200/90">Secure by design</p>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-white sm:text-[40px]">
                  Your money story stays
                  <br />
                  <span className="font-serif-accent text-emerald-200">yours alone.</span>
                </h2>
                <p className="mt-5 max-w-md text-[15px] leading-7 text-white/70">
                  Sessions use httpOnly cookies, passwords are hashed, and changing your password
                  signs out other devices. Export everything or delete your account whenever you choose.
                </p>
                <Link
                  to="/auth?mode=signup"
                  className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-[15px] font-semibold text-[#043d2b] shadow-lg transition hover:-translate-y-0.5 hover:bg-emerald-50"
                >
                  Create your account <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <ul className="grid content-center gap-3">
                {[
                  { icon: ShieldCheck, title: "Protected sessions", body: "httpOnly cookie sessions with instant sign-out everywhere on password change." },
                  { icon: Download, title: "Export anytime", body: "Transactions as CSV, or your complete data as JSON — no lock-in, ever." },
                  { icon: Wallet, title: "Account-scoped data", body: "Every record belongs to your account only. Nothing is shared or sold." },
                ].map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex gap-4 rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-200">
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-display text-[15px] font-semibold text-white">{title}</span>
                      <span className="mt-1 block text-sm leading-6 text-white/65">{body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-700">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-paper-600 sm:flex-row sm:px-6 lg:px-8">
          <Logo />
          <p>Ledgerly — built for everyday money decisions.</p>
          <Link to="/auth" className="inline-flex items-center gap-1 font-medium text-paper-400 transition hover:text-gold-500">
            Sign in <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  return (
    <div id="preview" className="rise-in-delay relative mx-auto mt-16 max-w-5xl scroll-mt-28 sm:mt-20" aria-label="Illustrative preview of the Ledgerly dashboard">
      {/* Floating cards */}
      <div className="float-soft absolute -left-4 top-16 z-10 hidden rounded-2xl border border-ink-700 bg-ink-900/95 px-4 py-3 text-left shadow-[0_24px_50px_-20px_rgba(11,30,21,0.35)] backdrop-blur lg:block xl:-left-16">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-600">Salary posted</p>
        <p className="mt-1 font-display text-lg font-semibold text-paper-100">Net pay added</p>
        <p className="text-[13px] font-medium text-gold-500">This month, on time</p>
      </div>
      <div className="float-soft absolute -right-4 bottom-20 z-10 hidden rounded-2xl border border-ink-700 bg-ink-900/95 px-4 py-3 text-left shadow-[0_24px_50px_-20px_rgba(11,30,21,0.35)] backdrop-blur [animation-delay:1.4s] lg:block xl:-right-16">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-600">Savings goal</p>
        <p className="mt-1 font-display text-lg font-semibold text-paper-100">Emergency fund</p>
        <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-ink-800" aria-hidden="true">
          <div className="progress-animated h-full w-[64%] rounded-full bg-gold-500" />
        </div>
        <p className="mt-1.5 text-[13px] font-medium text-gold-500">64% of target</p>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-ink-700 bg-ink-900 text-left shadow-[0_50px_110px_-40px_rgba(11,30,21,0.45)]">
        {/* Window chrome */}
        <div className="flex items-center gap-3 border-b border-ink-700 bg-ink-800/50 px-5 py-3">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-ink-600" />
            <span className="h-2.5 w-2.5 rounded-full bg-ink-600" />
            <span className="h-2.5 w-2.5 rounded-full bg-gold-500/70" />
          </span>
          <span className="mx-auto flex items-center gap-2 rounded-lg bg-ink-900 px-3 py-1 text-xs font-medium text-paper-600 ring-1 ring-ink-700">
            ledgerly — dashboard
          </span>
          <span className="rounded-full bg-gold-500/[0.09] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-500 ring-1 ring-gold-500/20">
            Preview
          </span>
        </div>

        <div className="grid sm:grid-cols-[180px_1fr]">
          {/* Mini sidebar */}
          <div className="hidden border-r border-ink-700 bg-ink-800/35 p-4 sm:block" aria-hidden="true">
            <div className="space-y-1">
              {["Dashboard", "Transactions", "Salary", "Budget", "Goals", "Reports"].map((item, i) => (
                <div
                  key={item}
                  className={`rounded-lg px-3 py-2 text-[13px] font-medium ${
                    i === 0 ? "bg-gold-500/[0.09] text-gold-600 ring-1 ring-gold-500/15" : "text-paper-400"
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-ink-700 bg-ink-900 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-paper-600">Budget left</p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink-800">
                <div className="progress-animated h-full w-[42%] rounded-full bg-gold-500" />
              </div>
              <p className="mt-2 text-xs text-paper-400">42% remaining</p>
            </div>
          </div>

          {/* Main preview */}
          <div className="p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-paper-600">This month</p>
                <p className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-paper-100 sm:text-2xl">
                  Income, spending &amp; what&apos;s left
                </p>
              </div>
              <span className="rounded-full bg-sage-500/[0.1] px-3 py-1 text-xs font-semibold text-sage-600 ring-1 ring-sage-500/20">
                On track
              </span>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { label: "Income", value: "Salary in", tone: "text-paper-100" },
                { label: "Spent", value: "Tracked daily", tone: "text-paper-100" },
                { label: "Saved", value: "Goals growing", tone: "text-gold-500" },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-2xl border border-ink-700 bg-ink-800/40 px-4 py-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-paper-600">{kpi.label}</p>
                  <p className={`mt-1.5 truncate font-display text-sm font-semibold sm:text-base ${kpi.tone}`}>{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* Cash-flow chart */}
            <div className="mt-4 rounded-2xl border border-ink-700 p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-paper-100">Six-month cash flow</p>
                <p className="text-xs text-paper-600">Illustrative</p>
              </div>
              <svg viewBox="0 0 640 190" className="w-full" role="img" aria-label="Illustrative rising cash-flow chart">
                <defs>
                  <linearGradient id="cashflow-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10a875" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#10a875" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="cashflow-line" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0a7a54" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                {[38, 76, 114, 152].map((y) => (
                  <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="rgb(var(--ink-700))" strokeWidth="1" strokeDasharray="3 5" />
                ))}
                <path
                  className="chart-area-fade"
                  d="M0,150 C70,142 110,118 170,124 C230,130 270,96 330,100 C390,104 430,70 490,62 C550,54 600,34 640,26 L640,190 L0,190 Z"
                  fill="url(#cashflow-area)"
                />
                <path
                  className="chart-line-draw"
                  d="M0,150 C70,142 110,118 170,124 C230,130 270,96 330,100 C390,104 430,70 490,62 C550,54 600,34 640,26"
                  fill="none"
                  stroke="url(#cashflow-line)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="490" cy="62" r="5" fill="#fff" stroke="#0a7a54" strokeWidth="3" />
                <circle cx="640" cy="26" r="5" fill="#0a7a54" stroke="#fff" strokeWidth="2.5" />
              </svg>
              <div className="mt-2 flex justify-between text-[11px] font-medium text-paper-600" aria-hidden="true">
                <span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {[
                { label: "Monthly budget", detail: "Spending tracked against your limit", width: "58%" },
                { label: "Savings goal", detail: "Contributions move you closer", width: "64%" },
              ].map((row) => (
                <div key={row.label} className="rounded-2xl border border-ink-700 px-4 py-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="text-sm font-semibold text-paper-100">{row.label}</p>
                    <p className="text-xs text-paper-400">{row.detail}</p>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-800" aria-hidden="true">
                    <div className="progress-animated h-full rounded-full bg-gradient-to-r from-gold-600 to-sage-400" style={{ width: row.width }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
