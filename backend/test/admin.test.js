"use strict";

process.env.NODE_ENV = "test";
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { loadConfig } = require("../config/env");
const { createApp } = require("../app");
const { isAdminUser } = require("../lib/adminAccess");
const requireAdmin = require("../middleware/admin");
const { toPublicUser } = require("../lib/serializers");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const Goal = require("../models/Goal");

const SECRET = "t".repeat(40);
const config = loadConfig({
  NODE_ENV: "test",
  JWT_SECRET: SECRET,
  ADMIN_EMAILS: "Boss@Example.com, second@example.com",
});
const app = createApp(config);

function fakeUser(overrides = {}) {
  return {
    _id: new mongoose.Types.ObjectId(),
    displayName: "Test User",
    email: "user@example.com",
    role: "user",
    currency: "BDT",
    passwordHash: "hashed-secret-value",
    googleId: "google-id-value",
    tokenVersion: 0,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    lastLoginAt: null,
    ...overrides,
  };
}

const allowlistAdmin = fakeUser({ email: "tanvirdev105@gmail.com", displayName: "Owner" });
const roleAdmin = fakeUser({ email: "role@example.com", role: "admin" });
const plainUser = fakeUser();
const usersById = new Map(
  [allowlistAdmin, roleAdmin, plainUser].map((u) => [String(u._id), u])
);

function tokenFor(user) {
  return jwt.sign({ sub: String(user._id), tv: 0 }, SECRET, {
    algorithm: "HS256",
    expiresIn: "1h",
  });
}

/** Stub User.findById (used by requireAuth) for the duration of fn. */
async function withStubbedAuth(fn) {
  const original = User.findById;
  User.findById = async (id) => usersById.get(String(id)) || null;
  try {
    return await fn();
  } finally {
    User.findById = original;
  }
}

/* ---------- config parsing + isAdminUser units ---------- */

test("ADMIN_EMAILS is parsed, trimmed, lowercased and deduped", () => {
  const parsed = loadConfig({
    NODE_ENV: "test",
    JWT_SECRET: SECRET,
    ADMIN_EMAILS: "  Admin@Example.COM , second@example.com,,ADMIN@example.com ",
  });
  assert.deepEqual(parsed.adminEmails, ["admin@example.com", "second@example.com"]);
  assert.deepEqual(loadConfig({ NODE_ENV: "test", JWT_SECRET: SECRET }).adminEmails, []);
  assert.deepEqual(config.adminEmails, ["boss@example.com", "second@example.com"]);
});

test("isAdminUser is true ONLY for the owner email, regardless of role or ADMIN_EMAILS", () => {
  assert.equal(isAdminUser({ role: "user", email: "tanvirdev105@gmail.com" }, config), true);
  assert.equal(isAdminUser({ role: "admin", email: " TanvirDev105@Gmail.com " }, config), true);
  assert.equal(isAdminUser({ email: "tanvirdev105@gmail.com" }, undefined), true);
  // Stored admin role grants nothing to anyone else.
  assert.equal(isAdminUser({ role: "admin", email: "x@example.com" }, config), false);
  assert.equal(isAdminUser({ role: "admin" }, undefined), false);
  // ADMIN_EMAILS allowlist grants nothing either (boss@example.com is in it).
  assert.equal(isAdminUser({ role: "user", email: "BOSS@example.com" }, config), false);
  assert.equal(isAdminUser({ role: "admin", email: "boss@example.com" }, config), false);
  assert.equal(isAdminUser({ role: "user", email: "user@example.com" }, config), false);
  assert.equal(isAdminUser({ role: "user" }, config), false);
  assert.equal(isAdminUser(null, config), false);
});

test("requireAdmin middleware: 401 unauthenticated, 403 non-admin, passes admin", () => {
  const run = (user) => {
    const result = { status: null, body: null, nexted: false };
    const req = { user, app: { locals: { config } } };
    const res = {
      status(code) { result.status = code; return this; },
      json(body) { result.body = body; return this; },
    };
    requireAdmin(req, res, () => { result.nexted = true; });
    return result;
  };
  assert.equal(run(undefined).status, 401);
  const forbidden = run(plainUser);
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.nexted, false);
  assert.equal(run(allowlistAdmin).nexted, true);
  // Role "admin" with a non-owner email is forbidden.
  const roleForbidden = run(roleAdmin);
  assert.equal(roleForbidden.status, 403);
  assert.equal(roleForbidden.nexted, false);
});

test("toPublicUser exposes role + isAdmin and no secrets", () => {
  const admin = toPublicUser(allowlistAdmin, config);
  assert.equal(admin.isAdmin, true);
  assert.equal(admin.role, "user"); // owner keeps stored role; email decides
  const plain = toPublicUser(plainUser, config);
  assert.equal(plain.isAdmin, false);
  assert.equal(plain.role, "user");
  const serialized = JSON.stringify(admin);
  assert.ok(!serialized.includes("hashed-secret-value"));
  assert.ok(!serialized.includes("google-id-value"));
});

/* ---------- route mounting: 401 / 403 / allowed ---------- */

test("admin routes return 401 when unauthenticated", async () => {
  for (const path of ["/api/admin/overview", "/api/admin/users", "/api/admin/transactions", "/api/admin/system"]) {
    await request(app).get(path).expect(401);
  }
});

test("admin routes return 403 for authenticated non-admins", async () => {
  await withStubbedAuth(async () => {
    for (const path of ["/api/admin/overview", "/api/admin/users", "/api/admin/transactions", "/api/admin/system"]) {
      const res = await request(app)
        .get(path)
        .set("Authorization", `Bearer ${tokenFor(plainUser)}`)
        .expect(403);
      assert.equal(res.body.message, "Admin access required");
    }
  });
});

test("only the owner can read /api/admin/system; role admin gets 403", async () => {
  await withStubbedAuth(async () => {
    for (const admin of [allowlistAdmin]) {
      const res = await request(app)
        .get("/api/admin/system")
        .set("Authorization", `Bearer ${tokenFor(admin)}`)
        .expect(200);
      assert.equal(res.body.environment, "test");
      assert.equal(res.body.nodeVersion, process.version);
      assert.ok(res.body.appVersion);
      assert.equal(typeof res.body.uptimeSeconds, "number");
      assert.equal(typeof res.body.dbReadyState, "number");
      // No database in tests: counts are null instead of hanging queries.
      if (res.body.dbReadyState !== 1) {
        assert.deepEqual(res.body.counts, {
          users: null, transactions: null, goals: null, budgets: null,
        });
      }
      const serialized = JSON.stringify(res.body);
      assert.ok(!serialized.includes(SECRET));
      assert.ok(!serialized.includes("boss@example.com"));
    }
    // Stored role "admin" with another email cannot read admin routes.
    await request(app)
      .get("/api/admin/system")
      .set("Authorization", `Bearer ${tokenFor(roleAdmin)}`)
      .expect(403);
  });
});

test("/api/auth/me reports isAdmin only for the owner, false for others", async () => {
  await withStubbedAuth(async () => {
    const adminRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(allowlistAdmin)}`)
      .expect(200);
    assert.equal(adminRes.body.user.isAdmin, true);
    assert.equal(adminRes.body.user.role, "user");

    const roleRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(roleAdmin)}`)
      .expect(200);
    assert.equal(roleRes.body.user.isAdmin, false);

    const plainRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(plainUser)}`)
      .expect(200);
    assert.equal(plainRes.body.user.isAdmin, false);
    assert.equal(plainRes.body.user.role, "user");
  });
});

test("invalid user id and invalid transaction type are 400 for admins", async () => {
  await withStubbedAuth(async () => {
    const auth = { Authorization: `Bearer ${tokenFor(allowlistAdmin)}` };
    await request(app).get("/api/admin/users/not-an-id").set(auth).expect(400);
    await request(app).get("/api/admin/transactions?type=banana").set(auth).expect(400);
  });
});

/* ---------- overview + users with stubbed models ---------- */

test("overview aggregates into the documented shape", async () => {
  const originals = {
    userCount: User.countDocuments,
    userAggregate: User.aggregate,
    txCount: Transaction.countDocuments,
    txAggregate: Transaction.aggregate,
    goalCount: Goal.countDocuments,
    budgetCount: Budget.countDocuments,
  };
  const today = new Date().toISOString().slice(0, 10);
  // Distinguish 7d vs 30d counts by recency of the $gte bound.
  User.countDocuments = async (filter) => {
    if (!filter.createdAt) return 42;
    const ageDays = (Date.now() - filter.createdAt.$gte.getTime()) / 86400000;
    return ageDays < 10 ? 5 : 12;
  };
  User.aggregate = async (pipeline) => {
    const text = JSON.stringify(pipeline);
    if (text.includes("dateToString")) return [{ _id: today, count: 3 }];
    if (text.includes("lastLoginAt")) return [{ _id: plainUser._id }];
    return [];
  };
  Transaction.countDocuments = async () => 100;
  Transaction.aggregate = async (pipeline) => {
    const text = JSON.stringify(pipeline);
    if (text.includes('"$owner"')) return [{ _id: allowlistAdmin._id }, { _id: plainUser._id }];
    if (text.includes('"$type"')) {
      return [
        { _id: "income", count: 40, totalAmount: 5000.555 },
        { _id: "expense", count: 60, totalAmount: 3000 },
      ];
    }
    if (text.includes('"$category"')) {
      return [{ _id: "Food", count: 25, totalAmount: 1234.5 }];
    }
    return [{ _id: null, totalVolume: 8000.555 }];
  };
  Goal.countDocuments = async () => 7;
  Budget.countDocuments = async () => 9;
  try {
    await withStubbedAuth(async () => {
      const res = await request(app)
        .get("/api/admin/overview")
        .set("Authorization", `Bearer ${tokenFor(allowlistAdmin)}`)
        .expect(200);
      assert.equal(res.body.totalUsers, 42);
      assert.equal(res.body.newUsers7d, 5);
      assert.equal(res.body.newUsers30d, 12);
      assert.equal(res.body.totalTransactions, 100);
      assert.equal(res.body.totalVolume, 8000.56);
      // 2 distinct transactors ∪ 1 login (already counted) = 2.
      assert.equal(res.body.activeUsers30d, 2);
      assert.equal(res.body.totalGoals, 7);
      assert.equal(res.body.totalBudgets, 9);
      assert.equal(res.body.signupsByDay.length, 14);
      assert.deepEqual(res.body.signupsByDay[13], { date: today, count: 3 });
      assert.deepEqual(res.body.transactionsByType, [
        { type: "income", count: 40, totalAmount: 5000.56 },
        { type: "expense", count: 60, totalAmount: 3000 },
      ]);
      assert.deepEqual(res.body.topCategories, [
        { category: "Food", count: 25, totalAmount: 1234.5 },
      ]);
    });
  } finally {
    User.countDocuments = originals.userCount;
    User.aggregate = originals.userAggregate;
    Transaction.countDocuments = originals.txCount;
    Transaction.aggregate = originals.txAggregate;
    Goal.countDocuments = originals.goalCount;
    Budget.countDocuments = originals.budgetCount;
  }
});

test("users list is paginated, capped, and never leaks secrets", async () => {
  const originals = {
    find: User.find,
    count: User.countDocuments,
    txAggregate: Transaction.aggregate,
  };
  let seenLimit = null;
  let seenFilter = null;
  User.find = (filter) => {
    seenFilter = filter;
    const chain = {
      select: () => chain,
      sort: () => chain,
      skip: () => chain,
      limit: (n) => { seenLimit = n; return chain; },
      lean: async () => [allowlistAdmin, plainUser],
    };
    return chain;
  };
  User.countDocuments = async () => 2;
  Transaction.aggregate = async () => [
    { _id: plainUser._id, transactionCount: 4, totalVolume: 999.999 },
  ];
  try {
    await withStubbedAuth(async () => {
      const res = await request(app)
        .get("/api/admin/users?search=a.b&page=1&limit=500")
        .set("Authorization", `Bearer ${tokenFor(allowlistAdmin)}`)
        .expect(200);
      assert.equal(seenLimit, 100); // max limit enforced
      // Search regex is escaped ("." must not act as a wildcard).
      assert.equal(seenFilter.$or[1].email.$regex, "a\\.b");
      assert.equal(res.body.total, 2);
      assert.equal(res.body.page, 1);
      assert.equal(res.body.limit, 100);
      const [boss, plain] = res.body.users;
      assert.equal(boss.isAdmin, true);
      assert.deepEqual(boss.providers, ["password", "google"]);
      assert.equal(boss.transactionCount, 0);
      assert.equal(plain.isAdmin, false);
      assert.equal(plain.transactionCount, 4);
      assert.equal(plain.totalVolume, 1000);
      assert.equal(plain.name, "Test User");
      const serialized = JSON.stringify(res.body);
      assert.ok(!serialized.includes("hashed-secret-value"));
      assert.ok(!serialized.includes("google-id-value"));
      assert.ok(!serialized.includes("passwordHash"));
      assert.ok(!serialized.includes("googleId"));
    });
  } finally {
    User.find = originals.find;
    User.countDocuments = originals.count;
    Transaction.aggregate = originals.txAggregate;
  }
});
