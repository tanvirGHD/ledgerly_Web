import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileJson, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage, downloadFromApi } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { CURRENCIES } from "../lib/format";
import Panel from "../components/Panel";
import { PageHeader } from "../components/StateViews";

// Default categories are stored in English; display them translated.
// User-created category names are shown as entered.
const DEFAULT_CATEGORY_KEYS = {
  Food: "cat3.food",
  Rent: "cat3.rent",
  Shopping: "cat3.shopping",
  Bills: "cat3.bills",
  Medical: "cat3.medical",
  Transport: "cat3.transport",
  Entertainment: "cat3.entertainment",
  Others: "cat3.others",
  Salary: "cat3.salary",
  Freelance: "cat3.freelance",
  "Other Income": "cat3.otherIncome",
};

export default function Settings() {
  const { user, setUser, signOut } = useAuth();
  const { lang, t } = useLanguage();
  const categoryLabel = (name) => (DEFAULT_CATEGORY_KEYS[name] ? t(DEFAULT_CATEGORY_KEYS[name]) : name);
  // Server error messages are English; in Bangla show the localized fallback.
  const errMsg = (err, key) => (lang === "bn" ? t(key) : apiErrorMessage(err, t(key)));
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
      toast.error(errMsg(err, "settings.loadCategoriesError"));
    }
  }, [lang, t]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadCategories(); }, [loadCategories]);

  async function addCategory(e) {
    e.preventDefault();
    if (!category.name.trim()) return;
    try {
      await api.post("/categories", { ...category, name: category.name.trim() });
      setCategory({ name: "", type: "expense" });
      loadCategories();
      toast.success(t("settings.categoryAdded"));
    } catch (err) {
      toast.error(errMsg(err, "settings.addCategoryError"));
    }
  }

  async function deleteCategory(id) {
    try {
      await api.delete(`/categories/${id}`);
      loadCategories();
      toast.success(t("settings.categoryRemoved"));
    } catch (err) {
      toast.error(errMsg(err, "settings.removeCategoryError"));
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    setBusy("profile");
    try {
      const res = await api.patch("/auth/me", { displayName: displayName.trim(), currency });
      setUser(res.data.user);
      toast.success(t("settings.profileUpdated"));
    } catch (err) {
      toast.error(errMsg(err, "settings.updateProfileError"));
    } finally {
      setBusy("");
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error(t("settings.passwordsMismatch"));
      return;
    }
    setBusy("password");
    try {
      const res = await api.post("/auth/change-password", {
        ...(user?.hasPassword ? { currentPassword } : {}),
        newPassword,
      });
      setUser(res.data.user);
      toast.success(user?.hasPassword ? t("settings.passwordUpdated") : t("settings.passwordSet"));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(errMsg(err, "settings.updatePasswordError"));
    } finally {
      setBusy("");
    }
  }

  async function exportData(kind) {
    setBusy(kind);
    try {
      if (kind === "json") await downloadFromApi("/account/export", "ledgerly-export.json");
      else await downloadFromApi("/transactions/export.csv", "ledgerly-transactions.csv");
      toast.success(t("settings.exportDownloaded"));
    } catch (err) {
      toast.error(errMsg(err, "settings.exportError"));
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
      toast.success(t("settings.accountDeleted"));
      await signOut().catch(() => {});
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(errMsg(err, "settings.deleteAccountError"));
      setBusy("");
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader title={t("nav.settings")} subtitle={t("settings.subtitle")} />

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title={t("settings.profile")}>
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
                {t("settings.signInLabel")} {user?.hasGoogle ? t("settings.google") : ""}{user?.hasGoogle && user?.hasPassword ? " + " : ""}{user?.hasPassword ? t("settings.emailPassword") : ""}
              </p>
            </div>
          </div>
          <form onSubmit={saveProfile} className="space-y-4">
            <label className="block text-sm">
              <span className="field-label">{t("settings.displayName")}</span>
              <input required maxLength={80} autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input" />
            </label>
            <label className="block text-sm">
              <span className="field-label">{t("settings.currency")}</span>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input">
                {CURRENCIES.map((c) => <option key={c} value={c}>{t(`settings.currency.${c}`)}</option>)}
              </select>
            </label>
            <button disabled={busy === "profile"} className="btn-primary">
              {busy === "profile" ? t("settings.saving") : t("settings.saveProfile")}
            </button>
          </form>
        </Panel>

        <Panel title={user?.hasPassword ? t("settings.changePassword") : t("settings.setPasswordPanel")}>
          {!user?.hasPassword && (
            <p className="mb-4 text-sm leading-relaxed text-paper-400">
              {t("settings.googlePasswordNote")}
            </p>
          )}
          <form onSubmit={changePassword} className="space-y-4">
            {user?.hasPassword && (
              <label className="block text-sm">
                <span className="field-label">{t("settings.currentPassword")}</span>
                <input type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input" />
              </label>
            )}
            <label className="block text-sm">
              <span className="field-label">{t("settings.newPassword")}</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input" placeholder={t("auth.passwordHint")} />
            </label>
            <label className="block text-sm">
              <span className="field-label">{t("settings.confirmNewPassword")}</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input" />
            </label>
            <button disabled={busy === "password"} className="btn-primary">
              {busy === "password" ? t("settings.saving") : user?.hasPassword ? t("settings.updatePassword") : t("settings.setPassword")}
            </button>
          </form>
        </Panel>

        <Panel title={t("settings.categories")}>
          <form onSubmit={addCategory} className="flex flex-col gap-2 sm:flex-row">
            <label className="flex-1">
              <span className="sr-only">{t("settings.newCategoryName")}</span>
              <input maxLength={80} value={category.name} onChange={(e) => setCategory({ ...category, name: e.target.value })} className="input" placeholder={t("settings.newCategory")} />
            </label>
            <label>
              <span className="sr-only">{t("settings.categoryType")}</span>
              <select value={category.type} onChange={(e) => setCategory({ ...category, type: e.target.value })} className="input sm:w-36">
                <option value="expense">{t("settings.expense")}</option>
                <option value="income">{t("settings.income")}</option>
              </select>
            </label>
            <button className="btn-primary">{t("common.add")}</button>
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
                <span>{categoryLabel(item.name)}</span>
                <span className="text-paper-600">{t(item.type === "income" ? "settings.typeIncome" : "settings.typeExpense")}</span>
                {!item.isDefault && (
                  <button onClick={() => deleteCategory(item._id)} className="text-brick-400" aria-label={t("settings.removeCategory", { name: categoryLabel(item.name) })}>
                    <Trash2 size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        </Panel>

        <Panel title={t("settings.yourData")}>
          <p className="text-sm leading-relaxed text-paper-400">
            {t("settings.dataBody")}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={() => exportData("json")} disabled={busy === "json"} className="btn-secondary">
              <FileJson size={16} aria-hidden="true" /> {busy === "json" ? t("settings.preparing") : t("settings.exportJson")}
            </button>
            <button onClick={() => exportData("csv")} disabled={busy === "csv"} className="btn-secondary">
              <Download size={16} aria-hidden="true" /> {busy === "csv" ? t("settings.preparing") : t("settings.exportCsv")}
            </button>
          </div>

          <div className="mt-8 border-t border-brick-500/25 pt-5">
            <h3 className="font-display font-semibold text-brick-400">{t("settings.deleteAccount")}</h3>
            <p className="mt-1 text-sm leading-relaxed text-paper-400">
              {t("settings.deleteBody")}
            </p>
            <button
              onClick={() => { setDeleteConfirm(""); setDeleteOpen(true); }}
              className="mt-4 inline-flex items-center gap-2 rounded-md border border-brick-500/50 px-4 py-2.5 text-sm font-medium text-brick-400 transition hover:bg-brick-500/10"
            >
              <Trash2 size={15} aria-hidden="true" /> {t("settings.deleteMyAccount")}
            </button>
          </div>
        </Panel>
      </div>

      {deleteOpen && (
        <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" role="presentation">
          <div className="modal-panel w-full max-w-md rounded-lg border border-ink-700/60 bg-ink-900 p-5" role="alertdialog" aria-modal="true" aria-label={t("settings.deleteAccount")}>
            <h2 className="font-display text-lg font-semibold text-paper-100">{t("settings.deleteTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-paper-400">
              {t("settings.deleteModalBody")}
              {user?.hasPassword ? t("settings.deleteEnterPassword") : t("settings.deleteTypeEmail", { email: user?.email })}
            </p>
            <label className="mt-4 block text-sm">
              <span className="sr-only">{user?.hasPassword ? t("settings.password") : t("settings.accountEmail")}</span>
              <input
                type={user?.hasPassword ? "password" : "email"}
                autoComplete={user?.hasPassword ? "current-password" : "email"}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                className="input"
                placeholder={user?.hasPassword ? t("settings.yourPassword") : user?.email}
              />
            </label>
            <div className="mt-6 flex gap-3">
              <button onClick={() => setDeleteOpen(false)} disabled={busy === "delete"} className="btn-secondary flex-1">
                {t("common.cancel")}
              </button>
              <button
                onClick={deleteAccount}
                disabled={busy === "delete" || !deleteConfirm}
                className="flex-1 rounded-md bg-brick-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brick-600 disabled:opacity-60"
              >
                {busy === "delete" ? t("settings.deleting") : t("settings.deleteEverything")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
