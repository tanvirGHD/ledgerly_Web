import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  ShieldCheck,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import api, { apiErrorMessage } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { formatDate, formatMoney } from "../lib/format";
import { useGsapEntrance } from "../lib/motion";
import Panel from "../components/Panel";
import Kpi from "../components/Kpi";
import { categoryLabel } from "../i18n/mainPages";

export default function Admin() {
  const { user } = useAuth();
  const { t, lang, locale } = useLanguage();
  const rootRef = useRef(null);
  useGsapEntrance(rootRef, "[data-animate]", [lang]);

  const [overview, setOverview] = useState(null);
  const [system, setSystem] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersMeta, setUsersMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isAdmin = Boolean(user?.isAdmin);
  const num = (value) => Number(value || 0).toLocaleString(locale);
  const digits = (value) =>
    String(value).replace(/[0-9]/g, (d) => Number(d).toLocaleString(locale));
  const dbStatusLabel = (status) =>
    status === "connected"
      ? t("admin.connected")
      : ["disconnected", "connecting", "disconnecting", "unknown"].includes(status)
        ? t(`admin2.db.${status}`)
        : t("admin.unavailable");
  const providerLabel = (provider) =>
    ["google", "password", "email"].includes(provider)
      ? t(`admin2.provider.${provider}`)
      : provider;
  const environmentLabel = (environment) =>
    ["production", "development", "test"].includes(environment)
      ? t(`admin2.env.${environment}`)
      : environment;

  const loadUsers = useCallback(async () => {
    const res = await api.get("/admin/users", {
      params: { search: search || undefined, page, limit: 15 },
    });
    setUsers(res.data.users || []);
    setUsersMeta({
      page: res.data.page || 1,
      totalPages: res.data.totalPages || 1,
      total: res.data.total || 0,
    });
  }, [search, page]);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError("");
    try {
      const [ov, sys, tx] = await Promise.all([
        api.get("/admin/overview"),
        api.get("/admin/system"),
        api.get("/admin/transactions", { params: { page: 1, limit: 15 } }),
      ]);
      setOverview(ov.data);
      setSystem(sys.data);
      setTransactions(tx.data.transactions || []);
      await loadUsers();
    } catch (err) {
      setError(apiErrorMessage(err, t("admin.loadError")));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, loadUsers, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isAdmin || loading) return;
    loadUsers().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  if (!isAdmin) {
    return (
      <div className="mx-auto flex w-full max-w-[720px] flex-col items-center py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gold-500/[0.09] text-gold-500 ring-1 ring-gold-500/20">
          <ShieldCheck size={30} aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-2xl font-semibold text-paper-100">{t("admin.deniedTitle")}</h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-paper-400">{t("admin.deniedBody")}</p>
      </div>
    );
  }

  const maxSignups = Math.max(1, ...(overview?.signupsByDay || []).map((d) => d.count));

  return (
    <div ref={rootRef} className="mx-auto w-full max-w-[1280px] space-y-7">
      <header data-animate className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-gold-500">
            <ShieldCheck size={14} aria-hidden="true" /> {t("nav.admin")}
          </p>
          <h1 className="font-display text-2xl font-semibold text-paper-100 sm:text-3xl">{t("admin.title")}</h1>
          <p className="mt-2 text-sm text-paper-400">{t("admin.subtitle")}</p>
        </div>
        {system && (
          <div className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-900 px-3.5 py-2.5 text-[13px] text-paper-400">
            <span
              className={`h-2 w-2 rounded-full ${system.dbStatus === "connected" ? "bg-sage-400" : "bg-brick-400"}`}
              aria-hidden="true"
            />
            {t("admin.dbStatus")}: {dbStatusLabel(system.dbStatus)}
            <span className="text-paper-600">· {t("admin2.version", { version: digits(system.appVersion) })}</span>
          </div>
        )}
      </header>

      {error && (
        <div className="rounded-2xl border border-brick-500/40 bg-ink-900 p-5" role="alert">
          <p className="text-sm text-brick-400">{error}</p>
          <button onClick={load} className="btn-secondary mt-4 !h-10">
            {t("admin.retry")}
          </button>
        </div>
      )}

      {loading && !overview ? (
        <div className="space-y-5" aria-busy="true" aria-label={t("common.loading")}>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-24 rounded-2xl" />
            ))}
          </section>
          <div className="skeleton h-72 rounded-2xl" />
          <div className="skeleton h-72 rounded-2xl" />
        </div>
      ) : (
        overview && (
          <>
            <section data-animate className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi label={t("admin.totalUsers")} value={num(overview.totalUsers)} accent="text-gold-400" helperText={t("admin2.newUsers7d", { count: num(overview.newUsers7d) })} />
              <Kpi label={t("admin.newUsers")} value={num(overview.newUsers30d)} />
              <Kpi label={t("admin.activeUsers")} value={num(overview.activeUsers30d)} accent="text-sage-400" />
              <Kpi label={t("admin.totalTransactions")} value={num(overview.totalTransactions)} helperText={`${t("admin.totalVolume")}: ${formatMoney(overview.totalVolume)}`} />
            </section>

            <section data-animate className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
              <Panel title={t("admin.signups")}>
                <div className="flex h-40 items-end gap-1.5 sm:gap-2.5" role="img" aria-label={t("admin.signups")}>
                  {(overview.signupsByDay || []).map((day) => (
                    <div key={day.date} className="group flex min-w-0 flex-1 flex-col items-center gap-2">
                      <span className="text-[11px] font-semibold font-tabular text-paper-400">{day.count ? num(day.count) : ""}</span>
                      <div
                        className="progress-animated w-full rounded-t-lg bg-gradient-to-t from-gold-600 to-sage-400"
                        style={{ height: `${Math.max(4, (day.count / maxSignups) * 110)}px` }}
                        title={`${formatDate(day.date)}: ${num(day.count)}`}
                      />
                      <span className="w-full truncate text-center text-[10px] text-paper-600">
                        {num(Number(day.date.slice(8)))}
                      </span>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title={t("admin.system")}>
                <dl className="space-y-3.5 text-sm">
                  <SystemRow icon={Database} label={t("admin.dbStatus")} value={dbStatusLabel(system?.dbStatus)} />
                  <SystemRow icon={Activity} label={t("admin.uptime")} value={formatUptime(system?.uptimeSeconds, t, locale)} />
                  <SystemRow icon={ShieldCheck} label={t("admin.version")} value={system ? t("admin2.version", { version: digits(system.appVersion) }) : "—"} />
                  <SystemRow icon={Wallet} label={t("admin.environment")} value={system?.environment ? environmentLabel(system.environment) : "—"} />
                  <SystemRow icon={Users} label={t("admin.totalUsers")} value={num(system?.counts?.users ?? overview.totalUsers)} />
                  <SystemRow icon={Target} label={t("admin.goals")} value={num(overview.totalGoals)} />
                </dl>
                {!!overview.topCategories?.length && (
                  <div className="mt-5 border-t border-ink-700/60 pt-4">
                    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-600">
                      {t("admin.category")}
                    </p>
                    <ul className="space-y-1.5 text-[13px]">
                      {overview.topCategories.slice(0, 5).map((c) => (
                        <li key={c.category} className="flex items-center justify-between gap-3">
                          <span className="truncate text-paper-400">{categoryLabel(t, c.category)}</span>
                          <span className="font-tabular text-paper-200">
                            {num(c.count)} · {formatMoney(c.totalAmount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Panel>
            </section>

            <section data-animate>
              <Panel
                title={`${t("admin.users")} (${num(usersMeta.total)})`}
                action={
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setPage(1);
                      loadUsers().catch(() => {});
                    }}
                    role="search"
                  >
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t("admin.searchUsers")}
                      aria-label={t("admin.searchUsers")}
                      className="input !h-10 w-48 sm:w-60"
                    />
                  </form>
                }
              >
                {users.length === 0 ? (
                  <p className="py-10 text-center text-sm text-paper-400">{t("admin.noUsers")}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-ink-700 text-[11px] uppercase tracking-[0.12em] text-paper-600">
                          <th className="py-2.5 pr-3 font-semibold">{t("admin.user")}</th>
                          <th className="py-2.5 pr-3 font-semibold">{t("admin.provider")}</th>
                          <th className="py-2.5 pr-3 font-semibold">{t("admin.joined")}</th>
                          <th className="py-2.5 pr-3 text-right font-semibold">{t("admin.activity")}</th>
                          <th className="py-2.5 text-right font-semibold">{t("admin.totalVolume")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-700/50">
                        {users.map((u) => (
                          <tr key={u.id} className="interactive-row">
                            <td className="py-3 pr-3">
                              <p className="font-medium text-paper-100">
                                {u.displayName || u.name}
                                {u.isAdmin && (
                                  <span className="ml-2 rounded-full bg-gold-500/[0.12] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold-500">
                                    {t("nav.admin")}
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-paper-400">{u.email}</p>
                            </td>
                            <td className="py-3 pr-3 text-paper-400">{(u.providers || []).map(providerLabel).join(", ") || "—"}</td>
                            <td className="py-3 pr-3 whitespace-nowrap text-paper-400">{formatDate(u.createdAt)}</td>
                            <td className="py-3 pr-3 text-right font-tabular text-paper-200">{num(u.transactionCount)}</td>
                            <td className="py-3 text-right font-tabular text-paper-200">{formatMoney(u.totalVolume, u.currency || "BDT")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {usersMeta.totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between text-sm text-paper-400">
                    <button
                      className="btn-ghost !h-9 disabled:opacity-40"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      {t("admin.prev")}
                    </button>
                    <span>
                      {t("admin.page")} {num(usersMeta.page)} / {num(usersMeta.totalPages)}
                    </span>
                    <button
                      className="btn-ghost !h-9 disabled:opacity-40"
                      disabled={page >= usersMeta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      {t("admin.next")}
                    </button>
                  </div>
                )}
              </Panel>
            </section>

            <section data-animate>
              <Panel title={t("admin.transactions")}>
                {transactions.length === 0 ? (
                  <p className="py-10 text-center text-sm text-paper-400">{t("admin.noTransactions")}</p>
                ) : (
                  <div className="divide-y divide-ink-700/50">
                    {transactions.map((tx) => {
                      const income = tx.type === "income";
                      return (
                        <div key={tx.id} className="flex items-center gap-3 py-3">
                          <span
                            role="img"
                            aria-label={income ? t("dashboard.income") : t("dashboard.expenses")}
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              income ? "bg-sage-500/12 text-sage-400" : "bg-brick-500/12 text-brick-400"
                            }`}
                          >
                            {income ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-paper-100">
                              {categoryLabel(t, tx.category)}
                              {tx.note ? <span className="text-paper-400"> · {tx.note}</span> : null}
                            </p>
                            <p className="truncate text-xs text-paper-400">
                              {tx.owner ? `${tx.owner.name} (${tx.owner.email})` : "—"} · {formatDate(tx.date)}
                            </p>
                          </div>
                          <p className={`shrink-0 font-tabular text-sm font-medium ${income ? "text-sage-400" : "text-brick-400"}`}>
                            {income ? "+" : "−"}
                            {formatMoney(tx.amount)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Panel>
            </section>
          </>
        )
      )}
    </div>
  );
}

function SystemRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="inline-flex items-center gap-2 text-paper-400">
        <Icon size={15} aria-hidden="true" /> {label}
      </dt>
      <dd className="font-medium font-tabular text-paper-100">{value}</dd>
    </div>
  );
}

function formatUptime(seconds, t, locale) {
  if (!Number.isFinite(seconds)) return "—";
  const num = (value) => value.toLocaleString(locale);
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return t("admin2.uptimeDaysHours", { days: num(d), hours: num(h) });
  if (h) return t("admin2.uptimeHoursMinutes", { hours: num(h), minutes: num(m) });
  return t("admin2.uptimeMinutes", { minutes: num(m) });
}
