"use strict";

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const compression = require("compression");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");

const { loadConfig } = require("./config/env");
const authRoutes = require("./routes/auth");
const accountRoutes = require("./routes/account");
const transactionRoutes = require("./routes/transactions");
const salaryRoutes = require("./routes/salary");
const budgetRoutes = require("./routes/budget");
const categoryRoutes = require("./routes/categories");
const reportRoutes = require("./routes/reports");
const goalRoutes = require("./routes/goals");
const adminRoutes = require("./routes/admin");

function createApp(config = loadConfig()) {
  const app = express();
  app.locals.config = config;
  app.disable("x-powered-by");
  if (config.trustProxy) app.set("trust proxy", config.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: false, // JSON API; the frontend sets its own policy
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  const allowedOrigins = new Set(config.clientUrls);
  if (!config.isProduction) {
    allowedOrigins.add("http://localhost:5173");
    allowedOrigins.add("http://127.0.0.1:5173");
  }
  app.use(
    cors({
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      origin(origin, callback) {
        // Same-origin requests and non-browser clients send no Origin.
        if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ""))) return callback(null, true);
        return callback(new Error("Origin not allowed by CORS"));
      },
    })
  );

  app.use(compression());
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  // Structured request log (method/path/status/duration only — never
  // bodies, cookies, tokens or other secrets/PII).
  app.use((req, res, next) => {
    const started = Date.now();
    res.on("finish", () => {
      if (req.path === "/api/health") return;
      console.log(JSON.stringify({
        level: res.statusCode >= 500 ? "error" : "info",
        method: req.method,
        path: req.path,
        status: res.statusCode,
        ms: Date.now() - started,
      }));
    });
    next();
  });

  // Authenticated API responses must never be cached by shared caches/CDNs.
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    next();
  });

  const skipRateLimit = config.isTest;
  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 600,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      skip: () => skipRateLimit,
      message: { message: "Too many requests. Please try again later." },
    })
  );
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => skipRateLimit,
    message: { message: "Too many authentication attempts. Please try again later." },
  });

  app.get("/api/health", (req, res) => {
    res.json({ ok: true, service: "ledgerly-api", time: new Date().toISOString() });
  });
  app.get("/api/health/ready", async (req, res) => {
    if (!config.isTest && mongoose.connection.readyState !== 1) {
      try {
        const { connectDb } = require("./lib/db");
        await connectDb(config);
      } catch { /* reported as unavailable below */ }
    }
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ ok: ready, database: ready ? "connected" : "unavailable" });
  });
  app.get("/", (req, res) => res.json({ service: "ledgerly-api", health: "/api/health" }));

  // Serverless instances start cold with no database connection, so connect
  // lazily (cached promise, small pool) before API routes run. If the
  // database is unreachable, fail with a clear 503 instead of hanging until
  // query timeouts; the frontend still loads and shows a friendly retry.
  app.use("/api", async (req, res, next) => {
    if (config.isTest || mongoose.connection.readyState === 1) return next();
    try {
      const { connectDb } = require("./lib/db");
      await connectDb(config);
      return next();
    } catch (err) {
      console.error(`Database connection failed: ${err.message}`);
      return res.status(503).json({ message: "Service temporarily unavailable. Please try again shortly." });
    }
  });

  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/account", accountRoutes);
  app.use("/api/transactions", transactionRoutes);
  app.use("/api/salaries", salaryRoutes);
  app.use("/api/budgets", budgetRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/goals", goalRoutes);
  const adminLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => skipRateLimit,
    message: { message: "Too many requests. Please try again later." },
  });
  app.use("/api/admin", adminLimiter, adminRoutes);

  app.use("/api", (req, res) => res.status(404).json({ message: "Not found" }));

  // Safe error handler: never leak internal messages or stack traces.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === "entity.too.large") {
      return res.status(413).json({ message: "Request body is too large" });
    }
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ message: "Request body must be valid JSON" });
    }
    if (err.code === 11000) {
      return res.status(409).json({ message: "That record already exists" });
    }
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ message: "Invalid data" });
    }
    if (err.expose && err.status) {
      return res.status(err.status).json({ message: err.message, ...(err.code ? { code: err.code } : {}) });
    }
    if (err.message === "Origin not allowed by CORS") {
      return res.status(403).json({ message: "Origin not allowed" });
    }
    console.error(err);
    if (process.env.SENTRY_DSN) {
      try {
        // Optional: only used if @sentry/node is installed and DSN is set.
        require("@sentry/node").captureException(err);
      } catch { /* error tracking is best-effort */ }
    }
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  });

  return app;
}

// Vercel's Express preset uses this file as the function entrypoint and
// requires the default export to be a function/server. Export a lazily
// initialised handler (config loads on first request, not at import time,
// so tests can still import createApp with their own config).
let cachedApp = null;
function handler(req, res) {
  if (!cachedApp) cachedApp = createApp();
  return cachedApp(req, res);
}

module.exports = handler;
module.exports.default = handler;
module.exports.createApp = createApp;
