export default function Panel({ title, action, children, className = "" }) {
  return (
    <section className={`surface-elevated min-w-0 rounded-2xl border border-ink-700 bg-ink-900 ${className}`}>
      {(title || action) && (
        <div className="flex min-h-[57px] items-center justify-between gap-3 border-b border-ink-700 px-5 py-3.5 sm:px-6">
          {title && <h3 className="font-display text-[15px] font-semibold text-paper-100">{title}</h3>}
          {action}
        </div>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}
