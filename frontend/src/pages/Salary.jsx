import { useCallback, useEffect, useState } from "react";
import { CircleCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatMoney, monthKey } from "../lib/format";
import Panel from "../components/Panel";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from "../components/StateViews";

const blank = () => ({
  source: "",
  gross: "",
  bonus: "",
  deductions: "",
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: "",
  notes: "",
});

export default function Salary() {
  const { user } = useAuth();
  const currency = user?.currency || "BDT";
  const [salaries, setSalaries] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank());
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sRes, dRes] = await Promise.all([api.get("/salaries"), api.get("/reports/dashboard")]);
      setSalaries(sRes.data.salaries);
      setDashboard(dRes.data);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load salary data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const active = salaries.find((s) => {
    const now = new Date();
    return new Date(s.effectiveFrom) <= now && (!s.effectiveTo || new Date(s.effectiveTo) >= now);
  });
  const computedNet =
    Number(form.gross || 0) + Number(form.bonus || 0) - Number(form.deductions || 0);
  const postedThisMonth = active?.postedMonths?.includes(monthKey());

  async function handleSubmit(e) {
    e.preventDefault();
    if (computedNet < 0) {
      toast.error("Deductions cannot exceed gross plus bonus");
      return;
    }
    setBusy(true);
    const payload = {
      source: form.source.trim(),
      gross: Number(form.gross),
      bonus: Number(form.bonus || 0),
      deductions: Number(form.deductions || 0),
      net: Math.round(computedNet * 100) / 100,
      effectiveFrom: form.effectiveFrom,
      effectiveTo: form.effectiveTo || null,
      notes: form.notes.trim(),
    };
    try {
      if (editing) await api.put(`/salaries/${editing._id}`, payload);
      else await api.post("/salaries", payload);
      toast.success(editing ? "Salary updated" : "Salary added");
      setForm(blank());
      setEditing(null);
      setFormOpen(false);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not save salary"));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await api.delete(`/salaries/${toDelete._id}`);
      toast.success("Salary entry deleted");
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not delete salary entry"));
    } finally {
      setBusy(false);
    }
  }

  async function handlePost(id) {
    try {
      await api.post(`/salaries/${id}/post-to-month`, {});
      toast.success("Posted this month's salary as income");
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not post salary"));
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader
        title="Salary"
        subtitle="Keep your salary history and post each month's net pay into your ledger."
        action={
          <button
            onClick={() => { setEditing(null); setForm(blank()); setFormOpen((v) => !v); }}
            className="btn-primary"
          >
            <Plus size={16} aria-hidden="true" /> Add salary
          </button>
        }
      />

      {error ? (
        <ErrorState title="We couldn't load your salary data." message={error} onRetry={load} />
      ) : loading ? (
        <LoadingSkeleton label="Loading salary" />
      ) : (
        <>
          {active && dashboard && (
            <Panel title="Current salary">
              <div className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
                <div className="min-w-0">
                  <p className="mb-1 text-xs text-paper-400">Source</p>
                  <p className="truncate text-paper-100">{active.source}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-paper-400">Net / month</p>
                  <p className="font-tabular text-gold-400">{formatMoney(active.net, currency)}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-paper-400">This month's income</p>
                  <p className="font-tabular text-sage-400">{formatMoney(dashboard.kpis.monthIncome, currency)}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-paper-400">Remaining</p>
                  <p className="font-tabular">{formatMoney(dashboard.kpis.monthRemaining, currency)}</p>
                </div>
              </div>
              <button
                onClick={() => handlePost(active._id)}
                disabled={postedThisMonth}
                className="btn-secondary mt-5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CircleCheck size={16} aria-hidden="true" />
                {postedThisMonth ? "Already posted this month" : "Add to this month"}
              </button>
            </Panel>
          )}

          {formOpen && (
            <Panel title={editing ? "Edit salary entry" : "New salary entry"}>
              <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Source">
                  <input required maxLength={120} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input" placeholder="Employer or client" />
                </Field>
                <Field label="Gross">
                  <input required type="number" min="0" step="0.01" value={form.gross} onChange={(e) => setForm({ ...form, gross: e.target.value })} className="input" />
                </Field>
                <Field label="Bonus">
                  <input type="number" min="0" step="0.01" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} className="input" placeholder="0" />
                </Field>
                <Field label="Deductions">
                  <input type="number" min="0" step="0.01" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: e.target.value })} className="input" placeholder="0" />
                </Field>
                <Field label="Net (calculated)">
                  <input readOnly value={formatMoney(computedNet, currency)} className="input font-tabular" aria-readonly="true" />
                </Field>
                <Field label="Effective from">
                  <input required type="date" value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} className="input" />
                </Field>
                <Field label="Effective to (optional)">
                  <input type="date" value={form.effectiveTo} onChange={(e) => setForm({ ...form, effectiveTo: e.target.value })} className="input" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Notes (optional)">
                    <input maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" />
                  </Field>
                </div>
                <div className="flex gap-3 sm:col-span-2 lg:col-span-3">
                  <button disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save salary"}</button>
                  <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">Cancel</button>
                </div>
              </form>
            </Panel>
          )}

          <Panel title="Salary history">
            {salaries.length === 0 ? (
              <EmptyState
                title="No salary entries yet"
                message="Add your current salary once, then post it into each month with one tap."
                action={
                  <button onClick={() => setFormOpen(true)} className="btn-primary">
                    <Plus size={16} aria-hidden="true" /> Add salary
                  </button>
                }
              />
            ) : (
              <div className="divide-y divide-ink-700/60">
                {salaries.map((s) => (
                  <div key={s._id} className="flex flex-col gap-3 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-paper-100">{s.source}</p>
                      <p className="text-xs text-paper-400">
                        {formatDate(s.effectiveFrom)} — {s.effectiveTo ? formatDate(s.effectiveTo) : "ongoing"}
                        {" · "}Gross {formatMoney(s.gross, currency)}
                        {s.bonus ? ` · Bonus ${formatMoney(s.bonus, currency)}` : ""}
                        {s.deductions ? ` · Deductions ${formatMoney(s.deductions, currency)}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <p className="font-tabular font-medium text-gold-400">{formatMoney(s.net, currency)}</p>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditing(s);
                            setForm({
                              source: s.source,
                              gross: s.gross,
                              bonus: s.bonus,
                              deductions: s.deductions,
                              effectiveFrom: new Date(s.effectiveFrom).toISOString().slice(0, 10),
                              effectiveTo: s.effectiveTo ? new Date(s.effectiveTo).toISOString().slice(0, 10) : "",
                              notes: s.notes || "",
                            });
                            setFormOpen(true);
                          }}
                          className="rounded p-2 text-paper-400 hover:bg-ink-800 hover:text-paper-100"
                          aria-label={`Edit salary from ${s.source}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setToDelete(s)}
                          className="rounded p-2 text-brick-400 hover:bg-ink-800"
                          aria-label={`Delete salary from ${s.source}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete salary entry?"
        message="This salary record will be removed. Transactions already posted from it stay in your ledger."
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block text-sm">
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}
