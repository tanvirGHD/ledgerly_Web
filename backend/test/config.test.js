"use strict";

process.env.NODE_ENV = "test";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadConfig } = require("../config/env");

test("production config fails fast without required secrets", () => {
  assert.throws(() => loadConfig({ NODE_ENV: "production" }), /MONGODB_URI is required/);
  // Boots with exactly the variables already present in Vercel
  // (FRONTEND_URL/CLIENT_URL, MONGODB_URI, JWT_SECRET, PORT): API_URL,
  // Google and SMTP are optional, and a short legacy JWT secret warns
  // instead of crash-looping the live API.
  const legacy = loadConfig({
    NODE_ENV: "production",
    MONGODB_URI: "mongodb+srv://example.invalid/ledgerly",
    JWT_SECRET: "legacy-secret",
    FRONTEND_URL: "https://leafy-meerkat-603428.netlify.app",
    PORT: "5000",
  });
  assert.equal(legacy.clientUrl, "https://leafy-meerkat-603428.netlify.app");
  assert.equal(legacy.apiUrl, "https://leafy-meerkat-603428.netlify.app");
  assert.equal(legacy.cookie.sameSite, "lax");
  assert.equal(legacy.google.enabled, false);
  assert.equal(legacy.smtp.enabled, false);
  assert.equal(
    legacy.google.redirectUri,
    "https://leafy-meerkat-603428.netlify.app/api/auth/google/callback"
  );
});

test("Google and SMTP settings must be complete sets", () => {
  assert.throws(
    () => loadConfig({ NODE_ENV: "test", GOOGLE_CLIENT_ID: "only-id" }),
    /GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET/
  );
  assert.throws(
    () => loadConfig({ NODE_ENV: "test", SMTP_HOST: "smtp.example.com" }),
    /SMTP_HOST, SMTP_USER, SMTP_PASS and SMTP_FROM/
  );
});

test("split deployment uses SameSite=None cookies, same-origin uses Lax", () => {
  const base = {
    NODE_ENV: "production",
    MONGODB_URI: "mongodb+srv://example.invalid/ledgerly",
    JWT_SECRET: "x".repeat(40),
  };
  const split = loadConfig({
    ...base,
    CLIENT_URL: "https://frontend.example.com",
    API_URL: "https://api.example.com",
  });
  assert.equal(split.cookie.sameSite, "none");
  assert.equal(split.cookie.secure, true);

  const sameOrigin = loadConfig({
    ...base,
    CLIENT_URL: "https://app.example.com",
    API_URL: "https://app.example.com",
  });
  assert.equal(sameOrigin.cookie.sameSite, "lax");
  assert.equal(sameOrigin.google.redirectUri, "https://app.example.com/api/auth/google/callback");
});
