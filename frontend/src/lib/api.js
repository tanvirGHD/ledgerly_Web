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
