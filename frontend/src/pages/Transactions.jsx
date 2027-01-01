import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage, downloadFromApi } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { categoryLabel, paymentMethodLabel, typeLabel } from "../i18n/txBudget";
import { formatMoney, formatDate } from "../lib/format";
import Panel from "../components/Panel";
import TransactionDialog from "../components/TransactionDialog";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from "../components/StateViews";

const PAGE_SIZE = 20;

export default function Transactions() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const currency = user?.currency || "BDT";
  const [searchParams] = useSearchParams();

  const [transactions, setTransactions] = useState([]);
  const [totals, setTotals] = useState({ income: 0, expense: 0, count: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    type: "",
    category: "",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: PAGE_SIZE };
      for (const [key, value] of Object.entries(filters)) if (value) params[key] = value;
      const res = await api.get("/transactions", { params });
      if (id !== requestId.current) return;
      setTransactions(res.data.transactions);
      setTotals(res.data.totals);
      setPagination(res.data.pagination);
    } catch (err) {
      if (id === requestId.current) setError(apiErrorMessage(err, t("tx.loadError")));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [filters, page, t]);

  useEffect(() => {
    api.get("/categories").then((res) => setCategories(res.data.categories)).catch(() => {});
  }, []);

  // Debounce typing in the search box; other filters apply immediately.
  useEffect(() => {
    const timer = setTimeout(load, filters.search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, filters.search]);

  function updateFilter(key, value) {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.delete(`/transactions/${toDelete._id}`);
      toast.success(t("tx.deleted"));
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, t("tx.deleteError")));
    } finally {
      setDeleting(false);
    }
  }

  async function exportCsv() {
    try {
      const params = {};
      for (const [key, value] of Object.entries(filters)) if (value) params[key] = value;
      await downloadFromApi("/transactions/export.csv", "ledgerly-transactions.csv", params);
      toast.success(t("tx.exportDone"));
    } catch (err) {
      toast.error(apiErrorMessage(err, t("tx.exportError")));
    }
  }

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      <PageHeader
        title={t("tx.title")}
        subtitle={t("tx.subtitle")}
        action={
          <div className="flex flex-wrap gap-2">
            <button onClick={exportCsv} className="btn-secondary">
              <Download size={16} aria-hidden="true" /> {t("tx.exportCsv")}
            </button>
            <button onClick={() => { setEditing(null); setDialogOpen(true); }} className="btn-primary">
              <Plus size={16} aria-hidden="true" /> {t("tx.add")}
            </button>
          </div>
        }
      />

      <Panel>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="relative md:col-span-2">
            <span className="sr-only">{t("tx.searchLabel")}</span>
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-paper-400" aria-hidden="true" />
            <input
              placeholder={t("tx.searchPlaceholder")}
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
              className="input pl-8"
            />
          </label>
          <label>
            <span className="sr-only">{t("tx.typeLabel")}</span>
            <select value={filters.type} onChange={(e) => updateFilter("type", e.target.value)} className="input">
              <option value="">{t("tx.allTypes")}</option>
              <option value="income">{typeLabel("income", t)}</option>
              <option value="expense">{typeLabel("expense", t)}</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{t("tx.categoryLabel")}</span>
            <select value={filters.category} onChange={(e) => updateFilter("category", e.target.value)} className="input">
              <option value="">{t("tx.allCategories")}</option>
              {categories.map((c) => (
                <option key={c._id} value={c.name}>{categoryLabel(c.name, t)} ({typeLabel(c.type, t)})</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className="sr-only">{t("tx.fromDate")}</span>
              <input type="date" value={filters.from} onChange={(e) => updateFilter("from", e.target.value)} className="input" />
            </label>
            <label>
              <span className="sr-only">{t("tx.toDate")}</span>
              <input type="date" value={filters.to} onChange={(e) => updateFilter("to", e.target.value)} className="input" />
            </label>
          </div>
        </div>
        {hasFilters && (
          <button
            onClick={() => { setFilters({ search: "", type: "", category: "", from: "", to: "" }); setPage(1); }}
            className="btn-ghost mt-3 !px-2 !py-1 text-xs"
          >
            {t("tx.clearFilters")}
          </button>
        )}
      </Panel>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-live="polite">
        <p className="text-paper-400">{t("tx.entries")} <span className="font-tabular text-paper-200">{totals.count.toLocaleString(locale)}</span></p>
        <p className="text-paper-400">{t("tx.filteredIncome")} <span className="font-tabular text-sage-400">{formatMoney(totals.income, currency)}</span></p>
        <p className="text-paper-400">{t("tx.filteredExpense")} <span className="font-tabular text-brick-400">{formatMoney(totals.expense, currency)}</span></p>
      </div>

      {error ? (
        <ErrorState title={t("tx.loadErrorTitle")} message={error} onRetry={load} />
      ) : (
        <Panel>
          {loading ? (
            <LoadingSkeleton label={t("tx.loading")} />
          ) : transactions.length === 0 ? (
            <EmptyState
              title={hasFilters ? t("tx.emptyFilteredTitle") : t("tx.emptyTitle")}
              message={hasFilters ? t("tx.emptyFilteredBody") : t("tx.emptyBody")}
              action={
                <button onClick={() => { setEditing(null); setDialogOpen(true); }} className="btn-primary">
                  <Plus size={16} aria-hidden="true" /> {t("tx.add")}
                </button>
              }
            />
          ) : (
            <div className="divide-y divide-ink-700/60">
              {transactions.map((tx) => (
                <div key={tx._id} className="interactive-row group flex flex-col gap-3 rounded-md px-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-paper-100">
                      {categoryLabel(tx.category, t)}{" "}
                      <span className="text-xs text-paper-600">· {paymentMethodLabel(tx.paymentMethod, t)}</span>
                    </p>
                    <p className="truncate text-xs text-paper-400">
                      {formatDate(tx.date)}{tx.notes ? ` · ${tx.notes}` : ""}{tx.source ? ` · ${tx.source}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <p className={`font-tabular font-medium ${tx.type === "income" ? "text-sage-400" : "text-brick-400"}`}>
                      {tx.type === "income" ? "+" : "−"}{formatMoney(tx.amount, currency)}
                    </p>
                    <div className="flex gap-1">
                      <button aria-label={t("tx.editAria", { category: categoryLabel(tx.category, t) })} onClick={() => { setEditing(tx); setDialogOpen(true); }} className="rounded p-2 text-paper-400 hover:bg-ink-800 hover:text-paper-100">
                        <Pencil size={15} />
                      </button>
                      <button aria-label={t("tx.deleteAria", { category: categoryLabel(tx.category, t) })} onClick={() => setToDelete(tx)} className="rounded p-2 text-brick-400 hover:bg-ink-800">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <nav className="mt-5 flex items-center justify-between border-t border-ink-700/60 pt-4" aria-label={t("tx.pagesAria")}>
              <button className="btn-secondary !px-3 !py-2" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft size={15} aria-hidden="true" /> {t("tx.prev")}
              </button>
              <p className="text-xs text-paper-400">{t("tx.pageOf", { page: pagination.page.toLocaleString(locale), total: pagination.totalPages.toLocaleString(locale) })}</p>
              <button className="btn-secondary !px-3 !py-2" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                {t("tx.next")} <ChevronRight size={15} aria-hidden="true" />
              </button>
            </nav>
          )}
        </Panel>
      )}

      <TransactionDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={load}
        categories={categories}
        existing={editing}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t("tx.deleteTitle")}
        message={t("tx.deleteMessage")}
        confirmLabel={t("common.delete")}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
