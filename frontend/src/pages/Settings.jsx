import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileJson, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage, downloadFromApi } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { CURRENCIES } from "../lib/format";
import Panel from "../components/Panel";
import { PageHeader } from "../components/StateViews";

export default function Settings() {
  const { user, setUser, signOut } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [currency, setCurrency] = useState(user?.currency || "BDT");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState({ name: "", type: "expense" });
  const [busy, setBusy] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  useEffect(() => {
    setDisplayName(user?.displayName || "");
    setCurrency(user?.currency || "BDT");
  }, [user?.displayName, user?.currency]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await api.get("/categories");
      setCategories(res.data.categories);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not load categories"));
    }
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  async function addCategory(e) {
    e.preventDefault();
    if (!category.name.trim()) return;
    try {
      await api.post("/categories", { ...category, name: category.name.trim() });
      setCategory({ name: "", type: "expense" });
      loadCategories();
      toast.success("Category added");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not add category"));
    }
  }

  async function deleteCategory(id) {
    try {
      await api.delete(`/categories/${id}`);
      loadCategories();
      toast.success("Category removed");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Default categories cannot be removed"));
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    setBusy("profile");
    try {
      const res = await api.patch("/auth/me", { displayName: displayName.trim(), currency });
      setUser(res.data.user);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not update profile"));
    } finally {
      setBusy("");
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy("password");
    try {
      const res = await api.post("/auth/change-password", {
        ...(user?.hasPassword ? { currentPassword } : {}),
        newPassword,
      });
      setUser(res.data.user);
      toast.success(user?.hasPassword ? "Password updated. Other devices have been signed out." : "Password set");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not update password"));
    } finally {
      setBusy("");
    }
  }

  async function exportData(kind) {
    setBusy(kind);
    try {
      if (kind === "json") await downloadFromApi("/account/export", "ledgerly-export.json");
      else await downloadFromApi("/transactions/export.csv", "ledgerly-transactions.csv");
      toast.success("Export downloaded");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not export your data"));
    } finally {
      setBusy("");
    }
  }

  async function deleteAccount() {
    setBusy("delete");
    try {
      await api.delete("/account", {
        data: user?.hasPassword ? { password: deleteConfirm } : { confirmEmail: deleteConfirm.trim() },
      });
      toast.success("Your account and data have been deleted");
      await signOut().catch(() => {});
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not delete account"));
      setBusy("");
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader title="Settings" subtitle="Update your profile, currency, password and data." />

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title="Profile">
          <div className="mb-5 flex items-center gap-3">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-500/15 font-display text-lg text-gold-400">
                {(user?.displayName || "?")[0]?.toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-paper-100">{user?.displayName}</p>
              <p className="truncate text-xs text-paper-400">{user?.email}</p>
              <p className="mt-1 text-xs text-paper-400">
                Sign-in: {user?.hasGoogle ? "Google" : ""}{user?.hasGoogle && user?.hasPassword ? " + " : ""}{user?.hasPassword ? "Email & password" : ""}
              </p>
            </div>
          </div>
          <form onSubmit={saveProfile} className="space-y-4">
            <label className="block text-sm">
              <span className="field-label">Display name</span>
              <input required maxLength={80} autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input" />
            </label>
            <label className="block text-sm">
              <span className="field-label">Currency</span>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input">
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <button disabled={busy === "profile"} className="btn-primary">
              {busy === "profile" ? "Saving…" : "Save profile"}
            </button>
          </form>
        </Panel>

        <Panel title={user?.hasPassword ? "Change password" : "Set a password"}>
          {!user?.hasPassword && (
            <p className="mb-4 text-sm leading-relaxed text-paper-400">
              You signed in with Google. Set a password if you also want to sign in with email.
            </p>
          )}
          <form onSubmit={changePassword} className="space-y-4">
            {user?.hasPassword && (
              <label className="block text-sm">
                <span className="field-label">Current password</span>
                <input type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input" />
              </label>
            )}
            <label className="block text-sm">
              <span className="field-label">New password</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input" placeholder="At least 8 characters" />
            </label>
            <label className="block text-sm">
              <span className="field-label">Confirm new password</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input" />
            </label>
            <button disabled={busy === "password"} className="btn-primary">
              {busy === "password" ? "Saving…" : user?.hasPassword ? "Update password" : "Set password"}
            </button>
          </form>
        </Panel>

        <Panel title="Categories">
          <form onSubmit={addCategory} className="flex flex-col gap-2 sm:flex-row">
            <label className="flex-1">
              <span className="sr-only">New category name</span>
              <input maxLength={80} value={category.name} onChange={(e) => setCategory({ ...category, name: e.target.value })} className="input" placeholder="New category" />
            </label>
            <label>
              <span className="sr-only">Category type</span>
              <select value={category.type} onChange={(e) => setCategory({ ...category, type: e.target.value })} className="input sm:w-36">
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </label>
            <button className="btn-primary">Add</button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((item) => (
              <span
                key={item._id}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${
                  item.type === "income"
                    ? "border-sage-500/25 bg-sage-500/12 text-sage-400"
                    : "border-brick-500/20 bg-brick-500/10 text-paper-300"
                }`}
              >
                <span>{item.name}</span>
                <span className="text-paper-600">{item.type}</span>
                {!item.isDefault && (
                  <button onClick={() => deleteCategory(item._id)} className="text-brick-400" aria-label={`Remove ${item.name} category`}>
                    <Trash2 size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        </Panel>

        <Panel title="Your data">
          <p className="text-sm leading-relaxed text-paper-400">
            Download everything Ledgerly stores for your account, or export just your transactions.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={() => exportData("json")} disabled={busy === "json"} className="btn-secondary">
              <FileJson size={16} aria-hidden="true" /> {busy === "json" ? "Preparing…" : "Export all data (JSON)"}
            </button>
            <button onClick={() => exportData("csv")} disabled={busy === "csv"} className="btn-secondary">
              <Download size={16} aria-hidden="true" /> {busy === "csv" ? "Preparing…" : "Transactions (CSV)"}
            </button>
          </div>

          <div className="mt-8 border-t border-brick-500/25 pt-5">
            <h3 className="font-display font-semibold text-brick-400">Delete account</h3>
            <p className="mt-1 text-sm leading-relaxed text-paper-400">
              Permanently deletes your account, transactions, salaries, budgets, categories and goals.
              Export your data first if you want a copy.
            </p>
            <button
              onClick={() => { setDeleteConfirm(""); setDeleteOpen(true); }}
              className="mt-4 inline-flex items-center gap-2 rounded-md border border-brick-500/50 px-4 py-2.5 text-sm font-medium text-brick-400 transition hover:bg-brick-500/10"
            >
              <Trash2 size={15} aria-hidden="true" /> Delete my account
            </button>
          </div>
        </Panel>
      </div>

      {deleteOpen && (
        <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" role="presentation">
          <div className="modal-panel w-full max-w-md rounded-lg border border-ink-700/60 bg-ink-900 p-5" role="alertdialog" aria-modal="true" aria-label="Delete account">
            <h2 className="font-display text-lg font-semibold text-paper-100">Delete your account?</h2>
            <p className="mt-2 text-sm leading-relaxed text-paper-400">
              This permanently deletes all of your Ledgerly data and cannot be undone.
              {user?.hasPassword ? " Enter your password to confirm." : ` Type ${user?.email} to confirm.`}
            </p>
            <label className="mt-4 block text-sm">
              <span className="sr-only">{user?.hasPassword ? "Password" : "Account email"}</span>
              <input
                type={user?.hasPassword ? "password" : "email"}
                autoComplete={user?.hasPassword ? "current-password" : "email"}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                className="input"
                placeholder={user?.hasPassword ? "Your password" : user?.email}
              />
            </label>
            <div className="mt-6 flex gap-3">
              <button onClick={() => setDeleteOpen(false)} disabled={busy === "delete"} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={deleteAccount}
                disabled={busy === "delete" || !deleteConfirm}
                className="flex-1 rounded-md bg-brick-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brick-600 disabled:opacity-60"
              >
                {busy === "delete" ? "Deleting…" : "Delete everything"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
