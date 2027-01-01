"use strict";

const DEV_JWT_SECRET = "ledgerly-development-only-secret-change-me-32chars";

function splitList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

function assertUrl(name, value, errors) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) {
      errors.push(`${name} must start with http:// or https://`);
    }
    return url;
  } catch {
    errors.push(`${name} must be a valid absolute URL`);
    return null;
  }
}

/**
 * Load and validate configuration. In production this fails fast instead of
 * starting a server with a missing database, a weak JWT secret, or ambiguous
 * public URLs (which would break CORS, cookies and OAuth redirects).
 */
function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || "development";
  const isProduction = nodeEnv === "production";
  const isTest = nodeEnv === "test";
  const errors = [];

  // CLIENT_URL is the current name; FRONTEND_URL is a legacy alias that
  // already exists in the Vercel project, so accept either.
  const clientUrls = splitList(env.CLIENT_URL || env.FRONTEND_URL);
  if (clientUrls.length === 0 && !isProduction) clientUrls.push("http://localhost:5173");
  if (isProduction && clientUrls.length === 0) errors.push("CLIENT_URL is required in production");
  clientUrls.forEach((url) => assertUrl("CLIENT_URL", url, errors));

  // API_URL is optional: in the Netlify-proxy production setup the public
  // API origin is the frontend origin, so it defaults to CLIENT_URL. This
  // lets the API boot with only the variables already set in Vercel.
  const apiUrl = (
    env.API_URL ||
    (isProduction ? clientUrls[0] || "" : "http://localhost:5000")
  ).replace(/\/+$/, "");
  if (apiUrl) assertUrl("API_URL", apiUrl, errors);

  const mongoUri = env.MONGODB_URI || "";
  if (isProduction && !mongoUri) errors.push("MONGODB_URI is required in production");
  if (mongoUri && !/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
    errors.push("MONGODB_URI must be a mongodb:// or mongodb+srv:// connection string");
  }

  const jwtSecret = env.JWT_SECRET || (isProduction ? "" : DEV_JWT_SECRET);
  if (isProduction && !jwtSecret) errors.push("JWT_SECRET is required in production");
  if (isProduction && jwtSecret && jwtSecret.length < 32) {
    // Warn rather than crash-loop the live API; rotation to a 32+ character
    // secret is a required deploy step (see docs/PRODUCTION.md).
    console.warn("WARNING: JWT_SECRET is shorter than 32 characters; rotate it to a longer random value.");
  }

  const google = {
    clientId: env.GOOGLE_CLIENT_ID || "",
    clientSecret: env.GOOGLE_CLIENT_SECRET || "",
    redirectUri:
      env.GOOGLE_REDIRECT_URI || (apiUrl ? `${apiUrl}/api/auth/google/callback` : ""),
  };
  const googleValuesPresent = [google.clientId, google.clientSecret].filter(Boolean).length;
  if (googleValuesPresent === 1) {
    errors.push("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured together");
  }
  if (googleValuesPresent === 2 && !google.redirectUri) {
    errors.push("GOOGLE_REDIRECT_URI (or API_URL) is required when Google sign-in is enabled");
  }
  if (google.redirectUri) assertUrl("GOOGLE_REDIRECT_URI", google.redirectUri, errors);
  google.enabled = googleValuesPresent === 2;

  const smtp = {
    host: env.SMTP_HOST || "",
    port: Number(env.SMTP_PORT || 587),
    secure: parseBoolean(env.SMTP_SECURE, Number(env.SMTP_PORT || 587) === 465),
    user: env.SMTP_USER || "",
    pass: env.SMTP_PASS || "",
    from: env.SMTP_FROM || env.SMTP_USER || "",
  };
  const smtpValuesPresent = [smtp.host, smtp.user, smtp.pass, smtp.from].filter(Boolean).length;
  if (smtpValuesPresent > 0 && smtpValuesPresent < 4) {
    errors.push("SMTP_HOST, SMTP_USER, SMTP_PASS and SMTP_FROM must be configured together");
  }
  if (!Number.isInteger(smtp.port) || smtp.port < 1 || smtp.port > 65535) {
    errors.push("SMTP_PORT must be a valid TCP port");
  }
  smtp.enabled = smtpValuesPresent === 4;

  // Admin allowlist: comma-separated emails, normalised once here so every
  // check is a plain lowercase comparison. Empty = no allowlist admins
  // (a user can still be admin via role === "admin" in the database).
  const adminEmails = [...new Set(splitList(env.ADMIN_EMAILS).map((e) => e.toLowerCase()))];

  const port = Number(env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push("PORT must be a valid TCP port");

  if (errors.length > 0) {
    throw new Error(`Invalid Ledgerly configuration:\n- ${errors.join("\n- ")}`);
  }

  const primaryClientUrl = clientUrls[0];
  let cookieSameSite = (env.COOKIE_SAMESITE || "").toLowerCase();
  if (!["lax", "strict", "none"].includes(cookieSameSite)) {
    // Same-origin production (recommended): Lax. Split frontend/API origins:
    // the session cookie is cross-site, so it needs SameSite=None + Secure.
    let crossSite = false;
    try {
      crossSite = new URL(primaryClientUrl).origin !== new URL(apiUrl).origin;
    } catch {
      crossSite = false;
    }
    cookieSameSite = isProduction && crossSite ? "none" : "lax";
  }

  return {
    nodeEnv,
    isProduction,
    isTest,
    port,
    mongoUri,
    jwtSecret,
    adminEmails,
    clientUrls,
    clientUrl: primaryClientUrl,
    apiUrl,
    google,
    smtp,
    cookie: {
      name: env.SESSION_COOKIE_NAME || "ledgerly_session",
      sameSite: cookieSameSite,
      secure: isProduction || cookieSameSite === "none",
      maxAgeMs: 14 * 24 * 60 * 60 * 1000,
    },
    // Production sits behind Netlify's /api proxy plus Vercel (2 hops), so
    // rate limiting sees the real client IP. Set TRUST_PROXY=1 if the API is
    // ever exposed directly on Vercel without the Netlify proxy.
    trustProxy:
      env.TRUST_PROXY === undefined || env.TRUST_PROXY === ""
        ? isProduction
          ? 2
          : false
        : /^\d+$/.test(env.TRUST_PROXY)
          ? Number(env.TRUST_PROXY)
          : parseBoolean(env.TRUST_PROXY, false),
  };
}

module.exports = { loadConfig, splitList, parseBoolean };
