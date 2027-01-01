"use strict";

const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const Goal = require("../models/Goal");
const Salary = require("../models/Salary");
const requireAuth = require("../middleware/auth");
const requireAdmin = require("../middleware/admin");
const { isAdminUser } = require("../lib/adminAccess");
const { ApiError, asyncHandler } = require("../lib/errors");
const { version: appVersion } = require("../package.json");

const router = express.Router();

// Every admin route requires a signed-in admin, checked server-side
// against the database user record; admin is the owner email only
// (see lib/adminAccess.js — role/ADMIN_EMAILS grant nothing).
router.use(requireAuth, requireAdmin);

const DAY_MS = 24 * 60 * 60 * 1000;
const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

function parsePagination(query) {
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limit = Math.min(100, Math.max(1, Math.floor(Number(query.limit)) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function paginationMeta({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function truncate(value, max = 120) {
  const text = String(value || "");
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * Explicit admin user serializer. passwordHash / googleId are read only to
 * derive provider booleans and are never included in the output; reset
 * tokens and tokenVersion are never selected at all.
 */
function toAdminUser(user, config, stats = {}) {
  const providers = [];
  if (user.passwordHash) providers.push("password");
  if (user.googleId) providers.push("google");
  return {
    id: String(user._id),
    name: user.displayName,
    displayName: user.displayName,
    email: user.email,
    providers,
    hasPassword: Boolean(user.passwordHash),
    hasGoogle: Boolean(user.googleId),
    role: user.role || "user",
    isAdmin: isAdminUser(user, config),
    currency: user.currency || null,
    createdAt: user.createdAt || null,
    lastLoginAt: user.lastLoginAt || null,
    transactionCount: stats.transactionCount || 0,
    totalVolume: roundMoney(stats.totalVolume),
  };
}

const ADMIN_USER_FIELDS =
  "displayName email role currency createdAt lastLoginAt passwordHash googleId";

async function transactionStatsByOwner(ownerIds) {
  if (ownerIds.length === 0) return new Map();
  const rows = await Transaction.aggregate([
    { $match: { owner: { $in: ownerIds } } },
    {
      $group: {
        _id: "$owner",
        transactionCount: { $sum: 1 },
        totalVolume: { $sum: "$amount" },
      },
    },
  ]);
  return new Map(rows.map((row) => [String(row._id), row]));
}

/* ---------------- Overview ---------------- */

router.get(
  "/overview",
  asyncHandler(async (req, res) => {
    const now = new Date();
    const since7d = new Date(now.getTime() - 7 * DAY_MS);
    const since30d = new Date(now.getTime() - 30 * DAY_MS);
    // Start (UTC) of the first day in the 14-day signup window.
    const signupStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 13 * DAY_MS
    );

    const [
      totalUsers,
      newUsers7d,
      newUsers30d,
      totalTransactions,
      totalGoals,
      totalBudgets,
      volumeRows,
      activeTxRows,
      activeLoginRows,
      signupRows,
      typeRows,
      categoryRows,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ createdAt: { $gte: since7d } }),
      User.countDocuments({ createdAt: { $gte: since30d } }),
      Transaction.countDocuments({}),
      Goal.countDocuments({}),
      Budget.countDocuments({}),
      Transaction.aggregate([
        { $group: { _id: null, totalVolume: { $sum: "$amount" } } },
      ]),
      // Active in 30d: created a transaction (createdAt = activity time,
      // not the possibly backdated transaction date) ...
      Transaction.aggregate([
        { $match: { createdAt: { $gte: since30d } } },
        { $group: { _id: "$owner" } },
      ]),
      // ... or signed in (lastLoginAt is only recorded from now on, so
      // historical logins before this feature are not counted).
      User.aggregate([
        { $match: { lastLoginAt: { $gte: since30d } } },
        { $group: { _id: "$_id" } },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: signupStart } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
            count: { $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate([
        {
          $group: {
            _id: "$type",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          },
        },
      ]),
      Transaction.aggregate([
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          },
        },
        { $sort: { count: -1, totalAmount: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const activeIds = new Set([
      ...activeTxRows.map((row) => String(row._id)),
      ...activeLoginRows.map((row) => String(row._id)),
    ]);

    const signupsByDate = new Map(signupRows.map((row) => [row._id, row.count]));
    const signupsByDay = Array.from({ length: 14 }, (_, i) => {
      const date = new Date(signupStart.getTime() + i * DAY_MS)
        .toISOString()
        .slice(0, 10);
      return { date, count: signupsByDate.get(date) || 0 };
    });

    const byType = new Map(typeRows.map((row) => [row._id, row]));
    const transactionsByType = ["income", "expense"].map((type) => ({
      type,
      count: byType.get(type)?.count || 0,
      totalAmount: roundMoney(byType.get(type)?.totalAmount),
    }));

    res.json({
      totalUsers,
      newUsers7d,
      newUsers30d,
      totalTransactions,
      totalVolume: roundMoney(volumeRows[0]?.totalVolume),
      activeUsers30d: activeIds.size,
      totalGoals,
      totalBudgets,
      signupsByDay,
      transactionsByType,
      topCategories: categoryRows.map((row) => ({
        category: row._id,
        count: row.count,
        totalAmount: roundMoney(row.totalAmount),
      })),
    });
  })
);

/* ---------------- Users ---------------- */

router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const config = req.app.locals.config;
    const pagination = parsePagination(req.query);
    const search = String(req.query.search || "").trim().slice(0, 100);
    const filter = search
      ? {
          $or: [
            { displayName: { $regex: escapeRegExp(search), $options: "i" } },
            { email: { $regex: escapeRegExp(search), $options: "i" } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(ADMIN_USER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const stats = await transactionStatsByOwner(users.map((user) => user._id));

    res.json({
      users: users.map((user) =>
        toAdminUser(user, config, stats.get(String(user._id)))
      ),
      ...paginationMeta(pagination, total),
    });
  })
);

router.get(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const config = req.app.locals.config;
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "Invalid user id");
    }
    const user = await User.findById(req.params.id)
      .select(ADMIN_USER_FIELDS)
      .lean();
    if (!user) throw new ApiError(404, "User not found");

    const [stats, recentTransactions, budgetsCount, goalsCount, salaryCount] =
      await Promise.all([
        transactionStatsByOwner([user._id]),
        Transaction.find({ owner: user._id })
          .select("type amount category date notes createdAt")
          .sort({ date: -1, createdAt: -1 })
          .limit(20)
          .lean(),
        Budget.countDocuments({ owner: user._id }),
        Goal.countDocuments({ owner: user._id }),
        Salary.countDocuments({ owner: user._id }),
      ]);

    res.json({
      user: {
        ...toAdminUser(user, config, stats.get(String(user._id))),
        budgetsCount,
        goalsCount,
        salaryCount,
        recentTransactions: recentTransactions.map((tx) => ({
          id: String(tx._id),
          type: tx.type,
          amount: roundMoney(tx.amount),
          category: tx.category,
          date: tx.date,
          note: truncate(tx.notes),
          createdAt: tx.createdAt,
        })),
      },
    });
  })
);

/* ---------------- Transactions ---------------- */

router.get(
  "/transactions",
  asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query);
    const type = req.query.type ? String(req.query.type) : null;
    if (type && !["income", "expense"].includes(type)) {
      throw new ApiError(400, "type must be income or expense");
    }
    const filter = type ? { type } : {};

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .select("owner type amount category date notes createdAt")
        .sort({ date: -1, createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .populate("owner", "displayName email")
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      transactions: transactions.map((tx) => ({
        id: String(tx._id),
        owner: tx.owner
          ? {
              id: String(tx.owner._id),
              name: tx.owner.displayName,
              email: tx.owner.email,
            }
          : null,
        amount: roundMoney(tx.amount),
        type: tx.type,
        category: tx.category,
        date: tx.date,
        note: truncate(tx.notes),
        createdAt: tx.createdAt,
      })),
      ...paginationMeta(pagination, total),
    });
  })
);

/* ---------------- System ---------------- */

const DB_STATES = ["disconnected", "connected", "connecting", "disconnecting"];

router.get(
  "/system",
  asyncHandler(async (req, res) => {
    const config = req.app.locals.config;
    const readyState = mongoose.connection.readyState;
    // Never run count queries against a disconnected database (they would
    // buffer and hang); report null counts instead. No env values or
    // secrets are ever included here.
    let counts = { users: null, transactions: null, goals: null, budgets: null };
    if (readyState === 1) {
      const [users, transactions, goals, budgets] = await Promise.all([
        User.countDocuments({}),
        Transaction.countDocuments({}),
        Goal.countDocuments({}),
        Budget.countDocuments({}),
      ]);
      counts = { users, transactions, goals, budgets };
    }

    res.json({
      dbStatus: DB_STATES[readyState] || "unknown",
      dbReadyState: readyState,
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      appVersion,
      environment: config.nodeEnv,
      counts,
    });
  })
);

module.exports = router;
