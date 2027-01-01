import { useCallback, useEffect, useState } from "react";
import { Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { categoryLabel } from "../i18n/txBudget";
import { formatMoney, monthKey } from "../lib/format";
import Panel from "../components/Panel";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from "../components/StateViews";

export default function Budget() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const currency = user?.currency || "BDT";
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [month, setMonth] = useState(monthKey());
  const [form, setForm] = useState({ category: "", limit: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bRes, cRes] = await Promise.all([
        api.get("/budgets", { params: { month } }),
        api.get("/categories"),
      ]);
      setBudgets(bRes.data.budgets);
      setCategories(cRes.data.categories.filter((c) => c.type === "expense"));
    } catch (err) {
      setError(apiErrorMessage(err, t("budget.loadError")));
    } finally {
      setLoading(false);
    }
  }, [month, t]);

  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.limit || Number(form.limit) <= 0) {
      toast.error(t("budget.limitError"));
      return;
    }
    setBusy(true);
    try {
      await api.post("/budgets", { month, category: form.category || null, limit: Number(form.limit) });
      toast.success(t("budget.saved"));
      setForm({ category: "", limit: "" });
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, t("budget.saveError")));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await api.delete(`/budgets/${toDelete._id}`);
      toast.success(t("budget.removed"));
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, t("budget.removeError")));
    } finally {
      setBusy(false);
    }
  }

  const monthLabel = new Date(`${month}-02T00:00:00`).toLocaleString(locale, {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader
        title={t("budget.title")}
        subtitle={t("budget.subtitle", { month: monthLabel })}
        action={
          <label className="block text-sm">
            <span className="sr-only">{t("budget.monthLabel")}</span>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value || monthKey())} className="input !w-auto" />
          </label>
        }
      />

      <Panel title={t("budget.setLimit")}>
        <form onSubmit={handleSubmit} className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1 text-sm">
            <span className="field-label">{t("budget.categoryLabel")}</span>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input">
              <option value="">{t("budget.overallLimit")}</option>
              {categories.map((c) => (
                <option key={c._id} value={c.name}>{categoryLabel(c.name, t)}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm sm:w-44">
            <span className="field-label">{t("budget.limit")}</span>
            <input type="number" min="0.01" step="0.01" required value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} className="input" placeholder={(0).toLocaleString(locale)} />
          </label>
          <button disabled={busy} className="btn-primary">
            <Plus size={16} aria-hidden="true" /> {busy ? t("budget.saving") : t("common.save")}
          </button>
        </form>
        <p className="mt-3 text-xs text-paper-400">{t("budget.helper")}</p>
      </Panel>

      {error ? (
        <ErrorState title={t("budget.loadErrorTitle")} message={error} onRetry={load} />
      ) : (
        <Panel title={t("budget.forMonth", { month: monthLabel })}>
          {loading ? (
            <LoadingSkeleton label={t("budget.loading")} />
          ) : budgets.length === 0 ? (
            <EmptyState
              title={t("budget.emptyTitle")}
              message={t("budget.emptyBody")}
              action={
                <button onClick={() => document.querySelector("select")?.focus()} className="btn-primary">
                  <PiggyBank size={16} aria-hidden="true" /> {t("budget.setFirst")}
                </button>
              }
            />
          ) : (
            <div className="space-y-6">
              {budgets.map((b) => {
                const pct = Math.min(100, (b.spent / b.limit) * 100 || 0);
                const over = b.spent > b.limit;
                const label = b.category ? categoryLabel(b.category, t) : t("budget.overall");
                return (
                  <div key={b._id}>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <p className="font-medium text-paper-100">{label}</p>
                      <div className="flex items-center gap-2">
                        <p className="font-tabular text-xs text-paper-400">
                          {formatMoney(b.spent, currency)} / {formatMoney(b.limit, currency)}
                          {" · "}{Math.round(pct).toLocaleString(locale)}%
                        </p>
                        <button
                          onClick={() => setForm({ category: b.category || "", limit: b.limit })}
                          className="rounded p-1.5 text-paper-400 hover:bg-ink-800 hover:text-paper-100"
                          aria-label={t("budget.editAria", { label })}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setToDelete(b)}
                          className="rounded p-1.5 text-brick-400 hover:bg-ink-800"
                          aria-label={t("budget.deleteAria", { label })}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-ink-800"
                      role="progressbar"
                      aria-valuenow={Math.round(pct)}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-label={t("budget.usedAria", { label })}
                    >
                      <div className={`progress-animated h-full rounded-full ${over ? "bg-brick-500" : "bg-sage-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className={`mt-1.5 text-xs ${over ? "text-brick-400" : "text-paper-400"}`}>
                      {over
                        ? t("budget.overBy", { amount: formatMoney(b.spent - b.limit, currency) })
                        : t("budget.remaining", { amount: formatMoney(b.limit - b.spent, currency) })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t("budget.removeTitle")}
        message={t("budget.removeMessage")}
        confirmLabel={t("budget.remove")}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
