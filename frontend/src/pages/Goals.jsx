import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatMoney } from "../lib/format";
import Panel from "../components/Panel";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from "../components/StateViews";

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
      setError(apiErrorMessage(err, "Could not load your goals."));
    } finally {
      setLoading(false);
    }
  }, []);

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
      toast.success(editing ? "Goal updated" : "Goal created");
      setFormOpen(false);
      setEditing(null);
      setForm(blank());
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not save goal"));
    } finally {
      setBusy(false);
    }
  }

  async function contribute(goal) {
    const amount = Number(contributions[goal._id]);
    if (!amount || amount <= 0) {
      toast.error("Enter an amount greater than zero");
      return;
    }
    try {
      const res = await api.post(`/goals/${goal._id}/contribute`, { amount });
      setGoals((current) => current.map((g) => (g._id === goal._id ? res.data.goal : g)));
      setContributions((c) => ({ ...c, [goal._id]: "" }));
      toast.success(
        res.data.goal.status === "completed" ? "Goal reached. Well done!" : "Contribution added"
      );
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not add contribution"));
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await api.delete(`/goals/${toDelete._id}`);
      toast.success("Goal deleted");
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not delete goal"));
    } finally {
      setBusy(false);
    }
  }

  const activeGoals = goals.filter((g) => g.status !== "archived");

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow="Save with intention"
        title="Savings goals"
        subtitle="Name what you're saving for, set a target, and add contributions as you go."
        action={
          <button onClick={startCreate} className="btn-primary">
            <Plus size={16} aria-hidden="true" /> New goal
          </button>
        }
      />

      {formOpen && (
        <Panel title={editing ? "Edit goal" : "New savings goal"}>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-sm sm:col-span-2 lg:col-span-1">
              <span className="field-label">Goal name</span>
              <input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="e.g. Emergency fund" />
            </label>
            <label className="block text-sm">
              <span className="field-label">Target amount</span>
              <input required type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} className="input" />
            </label>
            <label className="block text-sm">
              <span className="field-label">Already saved</span>
              <input type="number" min="0" step="0.01" value={form.savedAmount} onChange={(e) => setForm({ ...form, savedAmount: e.target.value })} className="input" placeholder="0" />
            </label>
            <label className="block text-sm">
              <span className="field-label">Deadline (optional)</span>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="input" />
            </label>
            <label className="block text-sm">
              <span className="field-label">Category (optional)</span>
              <input maxLength={80} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input" placeholder="e.g. Safety, Travel" />
            </label>
            <label className="block text-sm">
              <span className="field-label">Notes (optional)</span>
              <input maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" />
            </label>
            <div className="flex gap-3 sm:col-span-2 lg:col-span-3">
              <button disabled={busy} className="btn-primary">{busy ? "Saving…" : editing ? "Save changes" : "Create goal"}</button>
              <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </Panel>
      )}

      {error ? (
        <ErrorState title="We couldn't load your goals." message={error} onRetry={load} />
      ) : loading ? (
        <LoadingSkeleton label="Loading goals" />
      ) : activeGoals.length === 0 ? (
        <Panel>
          <EmptyState
            title="No savings goal yet"
            message="An emergency fund is a good first goal — even a small target makes saving feel concrete."
            action={
              <button onClick={startCreate} className="btn-primary">
                <Target size={16} aria-hidden="true" /> Create your first goal
              </button>
            }
          />
        </Panel>
      ) : (
        <section className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Your savings goals">
          {activeGoals.map((goal) => (
            <article key={goal._id} className="surface-elevated flex min-w-0 flex-col rounded-lg border border-ink-700/60 bg-ink-900 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-semibold text-paper-100">{goal.name}</h2>
                  <p className="mt-1 text-xs text-paper-400">
                    {goal.category ? `${goal.category} · ` : ""}
                    {goal.deadline ? `By ${formatDate(goal.deadline)}` : "No deadline"}
                  </p>
                </div>
                <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${goal.status === "completed" ? "bg-sage-500/15 text-sage-400" : "bg-gold-500/12 text-gold-400"}`}>
                  {goal.status === "completed" ? "Reached" : `${goal.progressPercent}%`}
                </span>
              </div>

              <div
                className="mt-5 h-2.5 overflow-hidden rounded-full bg-ink-800"
                role="progressbar"
                aria-valuenow={goal.progressPercent}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label={`${goal.name} progress`}
              >
                <div className="progress-animated h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-400" style={{ width: `${goal.progressPercent}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-tabular text-paper-400">
                <span><span className="text-paper-100">{formatMoney(goal.savedAmount, currency)}</span> saved</span>
                <span>{formatMoney(goal.remainingAmount, currency)} to go of {formatMoney(goal.targetAmount, currency)}</span>
              </div>
              {goal.notes && <p className="mt-3 text-xs leading-relaxed text-paper-400">{goal.notes}</p>}

              <form
                className="mt-5 flex gap-2"
                onSubmit={(e) => { e.preventDefault(); contribute(goal); }}
              >
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Contribution amount for {goal.name}</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={contributions[goal._id] || ""}
                    onChange={(e) => setContributions((c) => ({ ...c, [goal._id]: e.target.value }))}
                    className="input !py-2"
                    placeholder="Add amount"
                  />
                </label>
                <button className="btn-primary !px-3 !py-2">Add</button>
              </form>

              <div className="mt-4 flex gap-2 border-t border-ink-700/60 pt-4">
                <button onClick={() => startEdit(goal)} className="btn-ghost !px-2 !py-1 text-xs">
                  <Pencil size={13} aria-hidden="true" /> Edit
                </button>
                <button onClick={() => setToDelete(goal)} className="btn-ghost !px-2 !py-1 text-xs !text-brick-400">
                  <Trash2 size={13} aria-hidden="true" /> Delete
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this goal?"
        message={`"${toDelete?.name || "This goal"}" and its saved progress will be removed. Your transactions are not affected.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
