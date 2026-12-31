import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api, { apiErrorMessage, downloadFromApi } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { formatMoney } from "../lib/format";
import Panel from "../components/Panel";
import Kpi from "../components/Kpi";
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from "../components/StateViews";

const RANGES = [
  { key: "7d", label: "7 days" },
  { key: "4w", label: "4 weeks" },
  { key: "6m", label: "6 months" },
  { key: "year", label: "This year" },
];

const PIE_COLORS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `rgb(var(--pie-color-${n}))`);
const TOOLTIP_STYLE = {
  background: "rgb(var(--chart-tooltip))",
  border: "1px solid rgb(var(--chart-tooltip-border))",
  borderRadius: 6,
  color: "rgb(var(--paper-100))",
  fontSize: 12,
};

export default function Reports() {
  const { user } = useAuth();
  const currency = user?.currency || "BDT";
  const [range, setRange] = useState("7d");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/reports/range", { params: { range } });
      setData(res.data);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load this report."));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  async function exportCsv() {
    if (!data) return;
    try {
      await downloadFromApi("/transactions/export.csv", `ledgerly-transactions-${range}.csv`, {
        from: data.from.slice(0, 10),
        to: data.to.slice(0, 10),
      });
      toast.success("CSV export downloaded");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not export transactions"));
    }
  }

  const hasData = data && data.totals.count > 0;

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Trends and breakdowns across the period you choose."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex overflow-hidden rounded-md border border-ink-700/60 text-sm" role="group" aria-label="Report range">
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  onClick={() => setRange(r.key)}
                  aria-pressed={range === r.key}
                  className={`px-3 py-2 ${range === r.key ? "bg-gold-500 font-medium text-ink-950" : "text-paper-400 hover:bg-ink-800 hover:text-paper-100"}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button onClick={exportCsv} disabled={!hasData} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60">
              <Download size={15} aria-hidden="true" /> Export CSV
            </button>
          </div>
        }
      />

      {error ? (
        <ErrorState title="We couldn't load this report." message={error} onRetry={load} />
      ) : loading || !data ? (
        <LoadingSkeleton rows={4} label="Loading report" />
      ) : !hasData ? (
        <Panel>
          <EmptyState
            title="Nothing to report in this period"
            message="Add income or expenses, or choose a longer range, and your trends will appear here."
          />
        </Panel>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Kpi label="Income in period" value={formatMoney(data.totals.income, currency)} accent="text-sage-400" />
            <Kpi label="Expenses in period" value={formatMoney(data.totals.expense, currency)} accent="text-brick-400" />
            <Kpi
              label="Net in period"
              value={formatMoney(data.totals.income - data.totals.expense, currency)}
              helperText={`${data.totals.count} transactions`}
            />
          </section>

          <div className="grid min-w-0 gap-5 lg:grid-cols-3">
            <Panel title="Income vs expense by day" className="min-w-0 lg:col-span-2">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="rgb(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" stroke="rgb(var(--chart-axis))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={shortDate} minTickGap={24} />
                  <YAxis domain={[0, "dataMax"]} allowDecimals={false} tickCount={5} tickFormatter={formatChartValue} stroke="rgb(var(--chart-axis))" fontSize={11} tickLine={false} axisLine={false} width={48} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(v, name) => [formatMoney(v, currency), name === "income" ? "Income" : "Expenses"]}
                  />
                  <Bar dataKey="income" fill="rgb(var(--chart-income))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="expense" fill="rgb(var(--chart-expense))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Panel>

            <Panel title="Expenses by category" className="min-w-0">
              {data.categoryBreakdown.length === 0 ? (
                <p className="py-16 text-center text-sm text-paper-400">No expenses in this range.</p>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={230}>
                    <PieChart>
                      <Pie data={data.categoryBreakdown} dataKey="value" nameKey="category" innerRadius={55} outerRadius={86} paddingAngle={3} stroke="none">
                        {data.categoryBreakdown.map((item, i) => (
                          <Cell key={item.category} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v, name) => [formatMoney(v, currency), name]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-2 border-t border-ink-700/60 pt-4 min-[420px]:grid-cols-2">
                    {data.categoryBreakdown.map((item, index) => (
                      <div key={item.category} className="flex min-w-0 items-center gap-2 text-xs">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                        <span className="truncate text-paper-400">{item.category}</span>
                        <span className="ml-auto text-right font-tabular text-paper-200">{formatMoney(item.value, currency)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function shortDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

function formatChartValue(value) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}m`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return value;
}
