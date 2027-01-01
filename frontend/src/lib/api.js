import axios from "axios";
import { mainPages } from "../i18n/mainPages";

function normalizeApiBase(value) {
  if (!value) return "/api"; // same-origin deployment (recommended) and Vite dev proxy
  const trimmed = value.trim().replace(/\/+$/, "");
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

// Split deployment (e.g. Netlify frontend + Vercel API) must set
// VITE_API_URL=https://<api-host>/api at build time. Same-origin needs nothing.
export const API_BASE_URL = normalizeApiBase(import.meta.env.VITE_API_URL);
export const GOOGLE_AUTH_URL = `${API_BASE_URL}/auth/google`;

const api = axios.create({ baseURL: API_BASE_URL, withCredentials: true });

// Fast perceived loading: short-lived in-memory GET cache + in-flight
// dedupe so revisiting a page or parallel components don't refetch.
// Any mutation clears the cache so data is never stale after a write.
const GET_CACHE_TTL_MS = 20_000;
const getCache = new Map();
const inFlight = new Map();
const rawGet = api.get.bind(api);

function cacheKey(url, config) {
  return `${url}?${JSON.stringify(config?.params || {})}`;
}

api.get = (url, config) => {
  const cacheable = !config?.responseType && !url.includes("/auth/me");
  if (!cacheable) return rawGet(url, config);
  const key = cacheKey(url, config);
  const hit = getCache.get(key);
  if (hit && Date.now() - hit.at < GET_CACHE_TTL_MS) {
    return Promise.resolve(hit.response);
  }
  if (inFlight.has(key)) return inFlight.get(key);
  const request = rawGet(url, config)
    .then((response) => {
      getCache.set(key, { at: Date.now(), response });
      return response;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
};

for (const method of ["post", "put", "patch", "delete"]) {
  const raw = api[method].bind(api);
  api[method] = (...args) => {
    getCache.clear();
    return raw(...args);
  };
}

export function clearApiCache() {
  getCache.clear();
  inFlight.clear();
}

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const url = err.config?.url || "";
    const isAuthProbe = url.includes("/auth/me") || url.includes("/auth/signin") || url.includes("/auth/signup");
    if (status === 401 && !isAuthProbe && !window.location.pathname.startsWith("/auth")) {
      window.location.href = "/auth?session=expired";
    }
    return Promise.reject(err);
  }
);

// Known backend (English) messages -> translation key in i18n/mainPages.js.
// In Bangla mode an unrecognised English server/network message is never
// shown as-is: a generic Bangla message is returned instead.
const API_MESSAGE_KEYS = {
  "Something went wrong. Please try again.": "api.generic",
  "Invalid email or password": "api.invalidCredentials",
  "An account with this email already exists. Try signing in instead.": "api.emailExists",
  "Password must be at least 8 characters": "api.passwordTooShort",
  "Enter a valid email address": "api.invalidEmail",
  "Current password is incorrect": "api.currentPasswordIncorrect",
  "That category already exists": "api.categoryExists",
  "Transaction not found": "api.transactionNotFound",
  "Budget not found": "api.budgetNotFound",
  "Goal not found": "api.goalNotFound",
  "Salary not found": "api.salaryNotFound",
  "This salary has already been posted for this month": "api.salaryAlreadyPosted",
  "Net salary must be greater than zero to post it as income": "api.netSalaryPositive",
  "Deductions cannot exceed gross plus bonus": "api.deductionsExceed",
  "End date must be after the start date": "api.endDateAfterStart",
  "Amount must be greater than zero": "api.amountPositive",
  "Enter a valid date": "api.invalidDate",
  "Choose a password different from your current one": "api.passwordDifferent",
  "This reset link is invalid or has expired. Request a new one.": "api.resetLinkInvalid",
  "Not authenticated": "api.notAuthenticated",
  "Invalid or expired session": "api.sessionInvalid",
  "Admin access required": "api.adminRequired",
  "Nothing to update": "api.nothingToUpdate",
  "Category not found or cannot be removed": "api.categoryNotRemovable",
  "Enter your current password": "api.enterCurrentPassword",
  "Enter your password to confirm account deletion": "api.enterPasswordDelete",
  "Type your account email to confirm account deletion": "api.typeEmailDelete",
  "Invalid user id": "api.invalidUserId",
  "User not found": "api.userNotFound",
  "Net must equal gross + bonus - deductions": "api.netMustEqual",
  "type must be income or expense": "api.typeIncomeExpense",
};

const BENGALI = /[\u0980-\u09FF]/;

function isBanglaMode() {
  try {
    return localStorage.getItem("ledgerly_lang") === "bn";
  } catch {
    return false;
  }
}

export function apiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const message = err?.response?.data?.message || err?.message;
  if (!isBanglaMode()) return message || fallback;
  const key = message && API_MESSAGE_KEYS[message];
  if (key) return mainPages.bn[key];
  // Already-Bangla text (e.g. client-side validation) passes through.
  if (message && BENGALI.test(message)) return message;
  // Unknown English message: prefer a caller-supplied Bangla fallback,
  // otherwise the generic Bangla message — never the English original.
  if (fallback && BENGALI.test(fallback)) return fallback;
  return mainPages.bn["api.generic"];
}

export async function downloadFromApi(path, filename, params) {
  const res = await api.get(path, { params, responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default api;
