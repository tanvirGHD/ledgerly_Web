"use strict";

process.env.NODE_ENV = "test";
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { loadConfig } = require("../config/env");
const { createApp } = require("../app");
const User = require("../models/User");

const app = createApp(loadConfig({ NODE_ENV: "test", JWT_SECRET: "t".repeat(40) }));

test("health endpoint responds and unknown API routes 404 safely", async () => {
  const health = await request(app).get("/api/health").expect(200);
  assert.equal(health.body.ok, true);
  const missing = await request(app).get("/api/does-not-exist").expect(404);
  assert.equal(missing.body.message, "Not found");
});

test("protected routes reject unauthenticated and invalid-token requests", async () => {
  await request(app).get("/api/transactions").expect(401);
  await request(app).get("/api/auth/me").set("Authorization", "Bearer not-a-token").expect(401);
  await request(app).get("/api/goals").expect(401);
});

test("forgot-password never returns a reset token", async () => {
  const original = User.findOne;
  User.findOne = async () => null; // no account, no database needed
  try {
    const res = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nobody@example.com" })
      .expect(200);
    assert.equal(res.body.resetToken, undefined);
    assert.match(res.body.message, /If an account exists/);
  } finally {
    User.findOne = original;
  }
});

test("auth validation errors are safe and specific", async () => {
  const res = await request(app)
    .post("/api/auth/signup")
    .send({ displayName: "A", email: "bad", password: "short" })
    .expect(400);
  assert.match(res.body.message, /email|Password/);
});

test("security headers are present and JSON body limit is enforced", async () => {
  const res = await request(app).get("/api/health").expect(200);
  assert.ok(res.headers["x-content-type-options"]);
  await request(app)
    .post("/api/auth/signin")
    .send({ email: "a@example.com", password: "x".repeat(200000) })
    .expect(413);
});
