import { Languages } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { LANGUAGES } from "../i18n/translations";

export default function LanguageSwitcher({ className = "" }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-xl border border-ink-700 bg-ink-900 p-1 ${className}`}
      role="group"
      aria-label={t("common.language")}
    >
      <Languages size={15} className="ml-1.5 shrink-0 text-paper-600" aria-hidden="true" />
      {LANGUAGES.map(({ code, label, name }) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          title={name}
          className={`min-h-[32px] rounded-lg px-2.5 text-[13px] font-semibold transition ${
            lang === code
              ? "bg-gold-500 text-white shadow-sm dark:text-[#07130d]"
              : "text-paper-400 hover:bg-ink-800 hover:text-paper-100"
          }`}
          style={lang === code ? { color: "var(--on-primary, #fff)" } : undefined}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
