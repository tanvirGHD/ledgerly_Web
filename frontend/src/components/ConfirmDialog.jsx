import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const { t } = useLanguage();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" role="presentation">
      <div
        className="modal-panel w-full max-w-sm rounded-lg border border-ink-700/60 bg-ink-900 p-5"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2 className="font-display text-lg text-paper-100">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-paper-400">{message}</p>
        <div className="mt-6 flex gap-3">
          <button onClick={onCancel} disabled={busy} className="btn-secondary flex-1">
            {t("common.cancel")}
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 rounded-md bg-brick-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brick-600 disabled:opacity-60"
          >
            {busy ? t("confirm.pleaseWait") : confirmLabel ?? t("confirm.delete")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
