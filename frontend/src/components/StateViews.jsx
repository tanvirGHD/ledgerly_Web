import { AlertTriangle, Inbox } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export function LoadingSkeleton({ rows = 3, label }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-3" aria-busy="true" aria-label={label ?? t("state.loading")}>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="skeleton h-16 rounded-lg" />
      ))}
    </div>
  );
}

export function ErrorState({ title, message, onRetry }) {
  const { t } = useLanguage();
  return (
    <div className="rounded-lg border border-brick-500/40 bg-ink-900 p-6 text-center" role="alert">
      <AlertTriangle className="mx-auto mb-3 text-brick-400" size={24} aria-hidden="true" />
      <p className="font-display text-lg text-paper-100">{title ?? t("state.errorTitle")}</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-paper-400">
        {message || t("state.errorBody")}
      </p>
      {onRetry && (
        <button onClick={onRetry} className="btn-primary mt-5">
          {t("state.tryAgain")}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-gold-500/12 text-gold-400">
        <Inbox size={20} aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-paper-100">{title}</p>
      {message && <p className="mt-1 max-w-xs text-xs leading-relaxed text-paper-400">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, action }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-500">{eyebrow}</p>}
        <h1 className="break-words font-display text-2xl font-semibold text-paper-100 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-400">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
