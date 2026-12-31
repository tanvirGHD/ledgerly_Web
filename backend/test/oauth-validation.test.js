"use strict";

process.env.NODE_ENV = "test";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const { createPkcePair, signPayload, verifyPayload } = require("../lib/oauth");
const { parse, schemas, escapeRegExp } = require("../lib/validation");
const { csvRow } = require("../lib/csv");
const { toPublicGoal } = require("../lib/serializers");

test("PKCE challenge is the S256 hash of the verifier", () => {
  const { verifier, challenge } = createPkcePair();
  const expected = crypto.createHash("sha256").update(verifier).digest("base64url");
  assert.equal(challenge, expected);
  assert.ok(verifier.length >= 43);
});

test("signed OAuth state payload verifies and rejects tampering", () => {
  const secret = "s".repeat(40);
  const signed = signPayload({ state: "abc", verifier: "v" }, secret);
  assert.equal(verifyPayload(signed, secret).state, "abc");
  assert.equal(verifyPayload(`${signed}x`, secret), null);
  assert.equal(verifyPayload(signed, "wrong-secret"), null);
});

test("validation rejects mass assignment and bad values", () => {
  assert.throws(() => parse(schemas.transaction, {
    type: "expense", amount: 10, category: "Food", date: "2027-01-01", owner: "someone-else",
  }), /owner/);
  assert.throws(() => parse(schemas.transaction, {
    type: "expense", amount: 0, category: "Food", date: "2027-01-01",
  }), /greater than zero/);
  assert.throws(() => parse(schemas.signup, {
    displayName: "A", email: "not-an-email", password: "longenough",
  }), /valid email/);
  assert.throws(() => parse(schemas.signup, {
    displayName: "A", email: "a@example.com", password: "short",
  }), /at least 8/);
  assert.throws(() => parse(schemas.budget, { month: "2027-13", limit: 100 }), /YYYY-MM/);
  assert.throws(() => parse(schemas.salary, {
    source: "Job", gross: 1000, bonus: 0, deductions: 100, net: 1000, effectiveFrom: "2027-01-01",
  }), /Net must equal/);
});

test("search text is escaped before becoming a RegExp", () => {
  assert.equal(escapeRegExp("a.*b(c)"), "a\\.\\*b\\(c\\)");
});

test("CSV cells are quoted and formula injection is neutralised", () => {
  assert.equal(csvRow(["Food", '=HYPERLINK("x")', 'say "hi"']), '"Food","\'=HYPERLINK(""x"")","say ""hi"""');
});

test("goal serializer computes progress and remaining amount", () => {
  const goal = toPublicGoal({ targetAmount: 1000, savedAmount: 250 });
  assert.equal(goal.progressPercent, 25);
  assert.equal(goal.remainingAmount, 750);
});
