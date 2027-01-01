const SYMBOLS = {
  BDT: "৳",
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  JPY: "¥",
  CAD: "C$",
  AUD: "A$",
  CNY: "¥",
  SGD: "S$",
  AED: "د.إ",
};

export function currentLocale() {
  try {
    return localStorage.getItem("ledgerly_lang") === "bn" ? "bn-BD" : "en-US";
  } catch {
    return "en-US";
  }
}

export function formatMoney(amount, currency = "BDT") {
  const value = Number(amount || 0);
  const symbol = SYMBOLS[currency] || `${currency} `;
  const formatted = Math.abs(value).toLocaleString(currentLocale(), {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${value < 0 ? "−" : ""}${symbol}${formatted}`;
}

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function formatDate(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(currentLocale(), { day: "2-digit", month: "short", year: "numeric" });
}

export const CURRENCIES = Object.keys(SYMBOLS);

export function formatNumber(value, options = {}) {
  return Number(value || 0).toLocaleString(currentLocale(), options);
}

export function formatPercent(value, fractionDigits = 0) {
  const formatted = Number(value || 0).toLocaleString(currentLocale(), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return `${formatted}%`;
}
