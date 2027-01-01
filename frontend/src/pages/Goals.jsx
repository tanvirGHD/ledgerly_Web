import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { formatDate, formatMoney } from "../lib/format";
import Panel from "../components/Panel";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from "../components/StateViews";

const DEFAULT_CATEGORY_KEYS = {
  Food: "cat2.food",
  Rent: "cat2.rent",
  Shopping: "cat2.shopping",
  Bills: "cat2.bills",
  Medical: "cat2.medical",
  Transport: "cat2.transport",
  Entertainment: "cat2.entertainment",
  Others: "cat2.others",
  Salary: "cat2.salary",
  Freelance: "cat2.freelance",
  "Other Income": "cat2.otherIncome",
};

const blank = () => ({
  name: "",
  targetAmount: "",
  savedAmount: "",
  deadline: "",
  category: "",
  notes: "",
});

export default function Goals() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const displayCategory = (name) =>
    DEFAULT_CATEGORY_KEYS[name] ? t(DEFAULT_CATEGORY_KEYS[name]) : name;
  const currency = user?.currency || "BDT";
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank());
  const [busy, setBusy] = useState(false);
  const [contributions, setContributions] = useState({});
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/goals");
      setGoals(res.data.goals);
    } catch (err) {
      setError(apiErrorMessage(err, t("goals.loadError")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  function startCreate() {
    setEditing(null);
    setForm(blank());
    setFormOpen(true);
  }

  function startEdit(goal) {
    setEditing(goal);
    setForm({
      name: goal.name,
      targetAmount: goal.targetAmount,
      savedAmount: goal.savedAmount,
      deadline: goal.deadline ? new Date(goal.deadline).toISOString().slice(0, 10) : "",
      category: goal.category || "",
      notes: goal.notes || "",
    });
    setFormOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      targetAmount: Number(form.targetAmount),
      savedAmount: Number(form.savedAmount || 0),
      deadline: form.deadline || null,
      category: form.category.trim(),
      notes: form.notes.trim(),
    };
    try {
      if (editing) await api.put(`/goals/${editing._id}`, payload);
      else await api.post("/goals", payload);
      toast.success(editing ? t("goals.updated") : t("goals.created"));
      setFormOpen(false);
      setEditing(null);
      setForm(blank());
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, t("goals.saveError")));
    } finally {
      setBusy(false);
    }
  }

  async function contribute(goal) {
    const amount = Number(contributions[goal._id]);
    if (!amount || amount <= 0) {
      toast.error(t("goals.amountGreaterThanZero"));
      return;
    }
    try {
      const res = await api.post(`/goals/${goal._id}/contribute`, { amount });
      setGoals((current) => current.map((g) => (g._id === goal._id ? res.data.goal : g)));
      setContributions((c) => ({ ...c, [goal._id]: "" }));
      toast.success(
        res.data.goal.status === "completed" ? t("goals.reachedToast") : t("goals.contributionAdded")
      );
    } catch (err) {
      toast.error(apiErrorMessage(err, t("goals.contributionError")));
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await api.delete(`/goals/${toDelete._id}`);
      toast.success(t("goals.deleted"));
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, t("goals.deleteError")));
    } finally {
      setBusy(false);
    }
  }

  const activeGoals = goals.filter((g) => g.status !== "archived");

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={t("goals.eyebrow")}
        title={t("goals.title")}
        subtitle={t("goals.subtitle")}
        action={
          <button onClick={startCreate} className="btn-primary">
            <Plus size={16} aria-hidden="true" /> {t("goals.newGoal")}
          </button>
        }
      />

      {formOpen && (
        <Panel title={editing ? t("goals.editGoal") : t("goals.newSavingsGoal")}>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-sm sm:col-span-2 lg:col-span-1">
              <span className="field-label">{t("goals.goalName")}</span>
              <input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder={t("goals.goalNamePlaceholder")} />
            </label>
            <label className="block text-sm">
              <span className="field-label">{t("goals.targetAmount")}</span>
              <input required type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} className="input" />
            </label>
            <label className="block text-sm">
              <span className="field-label">{t("goals.alreadySaved")}</span>
              <input type="number" min="0" step="0.01" value={form.savedAmount} onChange={(e) => setForm({ ...form, savedAmount: e.target.value })} className="input" placeholder={(0).toLocaleString(locale)} />
            </label>
            <label className="block text-sm">
              <span className="field-label">{t("goals.deadlineOptional")}</span>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="input" />
            </label>
            <label className="block text-sm">
              <span className="field-label">{t("goals.categoryOptional")}</span>
              <input maxLength={80} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input" placeholder={t("goals.categoryPlaceholder")} />
            </label>
            <label className="block text-sm">
              <span className="field-label">{t("goals.notesOptional")}</span>
              <input maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" />
            </label>
            <div className="flex gap-3 sm:col-span-2 lg:col-span-3">
              <button disabled={busy} className="btn-primary">{busy ? t("goals.saving") : editing ? t("goals.saveChanges") : t("goals.createGoal")}</button>
              <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">{t("common.cancel")}</button>
            </div>
          </form>
        </Panel>
      )}

      {error ? (
        <ErrorState title={t("goals.loadErrorTitle")} message={error} onRetry={load} />
      ) : loading ? (
        <LoadingSkeleton label={t("goals.loading")} />
      ) : activeGoals.length === 0 ? (
        <Panel>
          <EmptyState
            title={t("goals.emptyTitle")}
            message={t("goals.emptyMessage")}
            action={
              <button onClick={startCreate} className="btn-primary">
                <Target size={16} aria-hidden="true" /> {t("goals.createFirst")}
              </button>
            }
          />
        </Panel>
      ) : (
        <section className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={t("goals.listAria")}>
          {activeGoals.map((goal) => (
            <article key={goal._id} className="surface-elevated flex min-w-0 flex-col rounded-lg border border-ink-700/60 bg-ink-900 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-semibold text-paper-100">{goal.name}</h2>
                  <p className="mt-1 text-xs text-paper-400">
                    {goal.category ? `${displayCategory(goal.category)} · ` : ""}
                    {goal.deadline ? t("goals.byDeadline", { date: formatDate(goal.deadline) }) : t("goals.noDeadline")}
                  </p>
                </div>
                <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${goal.status === "completed" ? "bg-sage-500/15 text-sage-400" : "bg-gold-500/12 text-gold-400"}`}>
                  {goal.status === "completed" ? t("goals.reached") : new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(goal.progressPercent / 100)}
                </span>
              </div>

              <div
                className="mt-5 h-2.5 overflow-hidden rounded-full bg-ink-800"
                role="progressbar"
                aria-valuenow={goal.progressPercent}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label={t("goals.progressAria", { name: goal.name })}
              >
                <div className="progress-animated h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-400" style={{ width: `${goal.progressPercent}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-tabular text-paper-400">
                <span><span className="text-paper-100">{formatMoney(goal.savedAmount, currency)}</span> {t("goals.savedWord")}</span>
                <span>{t("goals.toGo", { remaining: formatMoney(goal.remainingAmount, currency), target: formatMoney(goal.targetAmount, currency) })}</span>
              </div>
              {goal.notes && <p className="mt-3 text-xs leading-relaxed text-paper-400">{goal.notes}</p>}

              <form
                className="mt-5 flex gap-2"
                onSubmit={(e) => { e.preventDefault(); contribute(goal); }}
              >
                <label className="min-w-0 flex-1">
                  <span className="sr-only">{t("goals.contributionAria", { name: goal.name })}</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={contributions[goal._id] || ""}
                    onChange={(e) => setContributions((c) => ({ ...c, [goal._id]: e.target.value }))}
                    className="input !py-2"
                    placeholder={t("goals.addAmountPlaceholder")}
                  />
                </label>
                <button className="btn-primary !px-3 !py-2">{t("common.add")}</button>
              </form>

              <div className="mt-4 flex gap-2 border-t border-ink-700/60 pt-4">
                <button onClick={() => startEdit(goal)} className="btn-ghost !px-2 !py-1 text-xs">
                  <Pencil size={13} aria-hidden="true" /> {t("common.edit")}
                </button>
                <button onClick={() => setToDelete(goal)} className="btn-ghost !px-2 !py-1 text-xs !text-brick-400">
                  <Trash2 size={13} aria-hidden="true" /> {t("common.delete")}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t("goals.deleteTitle")}
        message={t("goals.deleteMessage", { name: toDelete?.name || t("goals.thisGoal") })}
        confirmLabel={t("common.delete")}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
