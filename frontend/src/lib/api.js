import axios from "axios";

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

export function apiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  return err?.response?.data?.message || err?.message || fallback;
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
