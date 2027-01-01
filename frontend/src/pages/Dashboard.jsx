import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronRight, ClipboardList, Plus, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { Area, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatMoney, monthKey } from "../lib/format";
import Panel from "../components/Panel";
import Kpi from "../components/Kpi";
import { useLanguage } from "../context/LanguageContext";
import { useGsapEntrance } from "../lib/motion";
import { categoryLabel } from "../i18n/mainPages";

const PIE_COLORS = [1, 2, 3, 4, 5, 6, 7, 8].map((color) => `rgb(var(--pie-color-${color}))`);
const CHART_TOOLTIP_STYLE = {
  background: "rgb(var(--chart-tooltip))",
  border: "1px solid rgb(var(--chart-tooltip-border))",
  borderRadius: 6,
  color: "rgb(var(--paper-100))",
  fontSize: 12,
};

export default function Dashboard() {
  const { user } = useAuth();
  const { t, lang, locale } = useLanguage();
  const rootRef = useRef(null);
  useGsapEntrance(rootRef, "[data-animate]", [lang]);
  const [data, setData] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [error, setError] = useState(false);
  const currency = user?.currency || "BDT";
  const currentMonth = new Date().toLocaleString(locale, { month: "long", year: "numeric" });

  function load() {
    setError(false);
    Promise.all([
      api.get("/reports/dashboard"),
      api.get("/budgets", { params: { month: monthKey() } }),
    ])
      .then(([report, budget]) => {
        setData(report.data);
        setBudgets(budget.data.budgets);
      })
      .catch(() => setError(true));
  }

  useEffect(load, []);

  if (error) return <DashboardErrorState onRetry={load} />;
  if (!data) return <DashboardSkeleton />;

  const { kpis, trend, categoryBreakdown, recentTransactions, goals = [] } = data;
  const trendData = trend.map((point) => {
    const date = point.monthKey ? new Date(`${point.monthKey}-02T00:00:00`) : null;
    return {
      ...point,
      monthLabel: date ? date.toLocaleString(locale, { month: "short" }) : point.month,
      labelText: date
        ? date.toLocaleString(locale, { month: "short", year: "numeric" })
        : point.label,
    };
  });
  const percent = (value, digits = 0) =>
    new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format(
      Number(value || 0) / 100
    );
  const noTransactionsThisMonth = Number(kpis.monthIncome) === 0 && Number(kpis.monthExpense) === 0;
  const totalBudget = budgets.find((item) => !item.category);
  const budgetPercent = totalBudget ? Math.min(100, (totalBudget.spent / totalBudget.limit) * 100 || 0) : 0;
  const budgetOver = totalBudget && totalBudget.spent > totalBudget.limit;

  return (
    <div ref={rootRef} className="mx-auto w-full max-w-[1280px] space-y-7">
      <header data-animate className="flex min-w-0 flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-500">{t("dashboard.overview")}</p>
          <h1 className="break-words font-display text-2xl font-semibold text-paper-100 sm:text-3xl">{t("dashboard.greeting", { name: user?.displayName || "" })}</h1>
          <p className="mt-2 text-sm text-paper-400">{t("dashboard.position", { month: currentMonth })}</p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Link to="/transactions" className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gold-500 px-3.5 py-2.5 text-sm font-semibold text-ink-950 transition-colors hover:bg-gold-400 focus-visible:ring-2 focus-visible:ring-gold-500 sm:w-auto"><Plus size={16} aria-hidden="true" /> {t("dashboard.addTransaction")}</Link>
        </div>
      </header>

      <section data-animate className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t("dashboard.balance")} value={formatMoney(kpis.balance, currency)} accent="text-gold-400" />
        <Kpi label={t("dashboard.incomeMonth")} value={formatMoney(kpis.monthIncome, currency)} accent="text-sage-400" helperText={noTransactionsThisMonth ? t("dashboard.noTx") : undefined} />
        <Kpi label={t("dashboard.expensesMonth")} value={formatMoney(kpis.monthExpense, currency)} accent="text-brick-400" helperText={noTransactionsThisMonth ? t("dashboard.noTx") : undefined} />
        <Kpi label={t("dashboard.remainingMonth")} value={formatMoney(kpis.monthRemaining, currency)} accent="text-paper-100" helperText={noTransactionsThisMonth ? t("dashboard.noTx") : undefined} />
      </section>

      <section data-animate className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.85fr)]">
        <Panel title={t("dashboard.cashflow")} action={<ChartLegend t={t} />}>
          <div className="mb-4 flex items-center gap-2 text-xs text-paper-400"><CalendarDays size={14} /> {t("dashboard.lastSix")}</div>
          <div className="min-w-0">
          <ResponsiveContainer width="100%" height={286}>
            <LineChart data={trendData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
              <defs><linearGradient id="cashFlowIncome" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgb(var(--chart-income))" stopOpacity={0.32} /><stop offset="100%" stopColor="rgb(var(--chart-income))" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="rgb(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="monthLabel" stroke="rgb(var(--chart-axis))" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis domain={[0, "dataMax"]} allowDecimals={false} tickCount={5} tickFormatter={(value) => formatChartValue(value, locale)} stroke="rgb(var(--chart-axis))" fontSize={11} tickLine={false} axisLine={false} width={52} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value, name) => [formatMoney(value, currency), name === "income" ? t("dashboard.income") : t("dashboard.expenses")]} labelFormatter={(_, payload) => payload?.[0]?.payload?.labelText || ""} />
              <Area type="monotone" dataKey="income" stroke="none" fill="url(#cashFlowIncome)" fillOpacity={1} isAnimationActive animationDuration={450} />
              <Line type="monotone" dataKey="income" stroke="rgb(var(--chart-income))" strokeWidth={2.5} dot={{ r: 3, fill: "rgb(var(--chart-income))", strokeWidth: 0 }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="expense" stroke="rgb(var(--chart-expense))" strokeWidth={2.5} dot={{ r: 3, fill: "rgb(var(--chart-expense))", strokeWidth: 0 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title={t("dashboard.budgetStatus")} action={<Link to="/budget" className="text-xs text-gold-400 hover:text-gold-300">{t("dashboard.manage")}</Link>}>
          {totalBudget ? <div className="flex h-full min-h-[286px] flex-col justify-between">
            <div><div className="mb-5 flex items-start justify-between gap-3"><div><p className="text-sm text-paper-400">{t("dashboard.overallLimit")}</p><p className="mt-1 font-display text-2xl font-semibold text-paper-100">{formatMoney(totalBudget.limit, currency)}</p></div><span className={`rounded-md px-2 py-1 text-xs font-medium ${budgetOver ? "bg-brick-500/15 text-brick-400" : "bg-sage-500/15 text-sage-400"}`}>{budgetOver ? t("dashboard.overBudget") : t("dashboard.onTrack")}</span></div><div className="h-2 overflow-hidden rounded-full bg-ink-800"><div className={`progress-animated h-full rounded-full ${budgetOver ? "bg-brick-500" : "bg-gold-500"}`} style={{ width: `${budgetPercent}%` }} /></div><div className="mt-2 flex justify-between text-xs text-paper-400"><span>{formatMoney(totalBudget.spent, currency)} {t("dashboard.spent")}</span><span>{percent(Math.round(budgetPercent))}</span></div></div>
            <div className="border-t border-ink-700/60 pt-4"><p className="text-xs uppercase tracking-[0.12em] text-paper-600">{t("dashboard.remaining")}</p><p className={`mt-1 font-display text-xl font-semibold ${budgetOver ? "text-brick-400" : "text-sage-400"}`}>{formatMoney(Math.abs(totalBudget.limit - totalBudget.spent), currency)}</p><p className="mt-1 text-xs text-paper-400">{budgetOver ? t("dashboard.overLimit") : t("dashboard.availableRest")}</p></div>
          </div> : <EmptyBudget t={t} />}
        </Panel>
      </section>

      <section data-animate className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Panel title={t("dashboard.recent")} action={<Link to="/transactions" className="inline-flex items-center gap-1 text-xs text-gold-400 hover:text-gold-300">{t("dashboard.viewAll")} <ChevronRight size={14} /></Link>}>
          {recentTransactions.length === 0 ? <EmptyActivity t={t} /> : <div className="divide-y divide-ink-700/60">{recentTransactions.slice(0, 6).map((transaction) => <ActivityRow key={transaction._id} transaction={transaction} currency={currency} />)}</div>}
        </Panel>

        <Panel title={t("dashboard.spendingMix")} action={<span className="text-xs text-paper-600">{currentMonth}</span>}>
          {categoryBreakdown.length === 0 ? <p className="py-14 text-center text-sm text-paper-400">{t("dashboard.noExpenses")}</p> : <div className="flex flex-col gap-4 sm:flex-row sm:items-center xl:flex-col xl:items-stretch"><ResponsiveContainer width="100%" height={180}><PieChart><Pie data={categoryBreakdown} dataKey="value" nameKey="category" innerRadius={52} outerRadius={78} paddingAngle={3} stroke="none">{categoryBreakdown.map((item, index) => <Cell key={item.category} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}</Pie><Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value, name) => [formatMoney(value, currency), categoryLabel(t, name)]} /></PieChart></ResponsiveContainer><div className="grid grid-cols-2 gap-x-4 gap-y-2">{categoryBreakdown.slice(0, 6).map((item, index) => <div key={item.category} className="flex min-w-0 items-center gap-2 text-xs"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} /><span className="truncate text-paper-400">{categoryLabel(t, item.category)}</span><span className="ml-auto text-right font-tabular text-paper-200">{formatMoney(item.value, currency)}</span></div>)}</div></div>}
        </Panel>
      </section>

      <Panel title={t("dashboard.goals")} action={<Link to="/goals" className="text-xs text-gold-400 hover:text-gold-300">{t("dashboard.manageGoals")}</Link>}>
        {goals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-paper-200">{t("dashboard.noGoal")}</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-paper-400">{t("dashboard.noGoalBody")}</p>
            <Link to="/goals" className="btn-primary mt-4 !px-3.5 !py-2 !text-xs">{t("dashboard.createGoal")}</Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {goals.map((goal) => (
              <div key={goal._id} className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-sm font-medium text-paper-100">{goal.name}</p>
                  <p className="shrink-0 text-xs font-tabular text-paper-400">{percent(goal.progressPercent, 1)}</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-valuenow={goal.progressPercent} aria-valuemin="0" aria-valuemax="100" aria-label={t("dash2.goalProgress", { name: goal.name })}>
                  <div className="progress-animated h-full rounded-full bg-gold-500" style={{ width: `${goal.progressPercent}%` }} />
                </div>
                <p className="mt-2 text-xs font-tabular text-paper-400">
                  {formatMoney(goal.savedAmount, currency)} {t("dashboard.of")} {formatMoney(goal.targetAmount, currency)}
                  {goal.deadline ? ` · ${t("dash2.goalBy", { date: formatDate(goal.deadline) })}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function ChartLegend({ t }) {
  return <div className="flex items-center gap-3 text-[11px] text-paper-400"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-gold-500" />{t("dashboard.income")}</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-brick-500" />{t("dashboard.expenses")}</span></div>;
}

function ActivityRow({ transaction, currency }) {
  const { t } = useLanguage();
  const income = transaction.type === "income";
  return <div className="flex items-center gap-3 py-3"><div role="img" aria-label={income ? t("dashboard.income") : t("dashboard.expenses")} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${income ? "bg-sage-500/12 text-sage-400" : "bg-brick-500/12 text-brick-400"}`}>{income ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}</div><div className="min-w-0 flex-1"><p className="truncate text-sm text-paper-100">{categoryLabel(t, transaction.category)}</p><p className="truncate text-xs text-paper-400">{formatDate(transaction.date)}{transaction.notes || transaction.source ? ` · ${transaction.notes || transaction.source}` : ""}</p></div><p className={`shrink-0 font-tabular text-sm font-medium ${income ? "text-sage-400" : "text-brick-400"}`}>{income ? "+" : "−"}{formatMoney(transaction.amount, currency)}</p></div>;
}

function EmptyActivity({ t }) {
  return <div className="flex flex-col items-center justify-center py-12 text-center"><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-ink-800 text-paper-400"><ClipboardList size={18} /></div><p className="text-sm text-paper-200">{t("dashboard.ledgerReady")}</p><p className="mt-1 max-w-xs text-xs leading-relaxed text-paper-400">{t("dashboard.ledgerReadyBody")}</p><Link to="/transactions" className="mt-4 inline-flex items-center gap-2 rounded-md bg-gold-500 px-3.5 py-2 text-xs font-medium text-ink-950 hover:bg-gold-400">{t("dashboard.addFirst")} <ChevronRight size={14} /></Link></div>;
}

function EmptyBudget({ t }) {
  return <div className="flex min-h-[286px] flex-col items-center justify-center text-center"><div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-gold-500/12 text-gold-400"><WalletCards size={20} /></div><p className="text-sm font-medium text-paper-200">{t("dashboard.noBudget")}</p><p className="mt-1 max-w-[220px] text-xs leading-relaxed text-paper-400">{t("dashboard.noBudgetBody")}</p><Link to="/budget" className="mt-4 inline-flex items-center gap-2 rounded-md bg-gold-500 px-3.5 py-2 text-xs font-medium text-ink-950 hover:bg-gold-400">{t("dashboard.createBudget")} <ChevronRight size={14} /></Link></div>;
}

function DashboardSkeleton() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-7" aria-label={t("dash2.loading")} aria-busy="true">
      <div className="space-y-2">
        <div className="skeleton h-3 w-32 rounded" />
        <div className="skeleton h-9 w-64 max-w-full rounded sm:w-80" />
        <div className="skeleton h-4 w-52 max-w-full rounded sm:w-64" />
      </div>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton h-24 rounded-lg" />)}
      </section>
      <section data-animate className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.85fr)]">
        <div className="skeleton h-[390px] rounded-lg" />
        <div className="skeleton h-[390px] rounded-lg" />
      </section>
      <section data-animate className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="skeleton h-[330px] rounded-lg" />
        <div className="skeleton h-[330px] rounded-lg" />
      </section>
    </div>
  );
}

function DashboardErrorState({ onRetry }) {
  const { t } = useLanguage();
  const unavailable = t("dash2.unavailable");
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5">
      <div className="rounded-lg border border-brick-500/40 bg-ink-900 p-5" role="alert">
        <p className="font-display text-lg text-paper-100">{t("dash2.errorTitle")}</p>
        <p className="mt-2 text-sm text-paper-400">{t("dash2.errorBody")}</p>
        <button onClick={onRetry} className="mt-4 rounded-md bg-gold-500 px-4 py-2 text-sm font-medium text-ink-950 hover:bg-gold-400">{t("dash2.tryAgain")}</button>
      </div>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[t("dashboard.balance"), t("dashboard.incomeMonth"), t("dashboard.expensesMonth"), t("dashboard.remainingMonth")].map((label) => (
          <div key={label} className="min-w-0 rounded-lg border border-ink-700/60 bg-ink-900 p-4">
            <p className="text-xs text-paper-400">{label}</p>
            <p className="mt-3 text-xs text-brick-400">{unavailable}</p>
          </div>
        ))}
      </section>
      <section className="grid min-w-0 gap-5 xl:grid-cols-2">
        <DashboardErrorPanel title={t("dashboard.cashflow")} message={unavailable} />
        <DashboardErrorPanel title={t("dashboard.recent")} message={unavailable} />
        <DashboardErrorPanel title={t("dashboard.spendingMix")} message={unavailable} />
      </section>
    </div>
  );
}

function DashboardErrorPanel({ title, message }) {
  return (
    <div className="min-w-0 rounded-lg border border-ink-700/60 bg-ink-900">
      <h2 className="border-b border-ink-700/60 px-5 py-4 font-display text-base text-paper-100">{title}</h2>
      <p className="px-5 py-10 text-center text-sm text-brick-400" role="alert">{message}</p>
    </div>
  );
}

function formatChartValue(value, locale) {
  if (locale === "bn-BD") {
    return new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}m`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(value);
}