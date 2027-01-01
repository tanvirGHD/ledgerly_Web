import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

// Values may already contain Bengali digits (০-৯) when formatted for bn-BD,
// e.g. "৳১২,৩৪৫.৬৭". Parse either digit set, then re-format animated numbers
// with the current locale (bn-BD for Bangla, en-US for English).
function parseValue(value) {
  const match = String(value).match(/^(.*?)(-?[\d০-৯,]+(?:\.[\d০-৯]+)?)(.*)$/);
  if (!match) return null;
  const ascii = match[2].replace(/[০-৯]/g, (digit) => String(BENGALI_DIGITS.indexOf(digit)));
  const target = Number(ascii.replace(/,/g, ""));
  const decimalPlaces = (ascii.split(".")[1] || "").length;
  return { prefix: match[1], suffix: match[3], target, decimalPlaces };
}

function formatValue(parsed, amount, locale) {
  return `${parsed.prefix}${amount.toLocaleString(locale, {
    minimumFractionDigits: parsed.decimalPlaces,
    maximumFractionDigits: parsed.decimalPlaces,
  })}${parsed.suffix}`;
}

export default function Kpi({ label, value, accent = "text-paper-100", helperText }) {
  const { locale } = useLanguage();
  const [displayValue, setDisplayValue] = useState(() => {
    const parsed = parseValue(value);
    return parsed && Number.isFinite(parsed.target) ? formatValue(parsed, 0, locale) : value;
  });

  useEffect(() => {
    const parsed = parseValue(value);
    if (!parsed || !Number.isFinite(parsed.target)) {
      setDisplayValue(value);
      return undefined;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setDisplayValue(formatValue(parsed, parsed.target, locale));
      return undefined;
    }

    const startedAt = performance.now();
    let frame;
    function animate(now) {
      const progress = Math.min(1, (now - startedAt) / 480);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(formatValue(parsed, parsed.target * eased, locale));
      if (progress < 1) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value, locale]);

  return (
    <div className="surface-elevated interactive-surface min-w-0 rounded-2xl border border-ink-700 bg-ink-900 px-5 py-5">
      <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-600">{label}</p>
      <p className={`break-words font-display text-[26px] font-semibold leading-none font-tabular ${accent}`}>{displayValue}</p>
      {helperText && <p className="mt-2.5 text-[13px] leading-relaxed text-paper-400">{helperText}</p>}
    </div>
  );
}
