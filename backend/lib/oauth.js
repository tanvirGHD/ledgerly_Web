"use strict";

const crypto = require("crypto");

const OAUTH_COOKIE = "ledgerly_oauth";

function base64url(buffer) {
  return Buffer.from(buffer).toString("base64url");
}

function createPkcePair() {
  const verifier = base64url(crypto.randomBytes(48));
  const challenge = base64url(crypto.createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

function createState() {
  return base64url(crypto.randomBytes(32));
}

function signPayload(payload, secret) {
  const body = base64url(JSON.stringify(payload));
  const signature = base64url(crypto.createHmac("sha256", secret).update(body).digest());
  return `${body}.${signature}`;
}

function verifyPayload(value, secret) {
  if (!value || typeof value !== "string") return null;
  const [body, signature] = value.split(".");
  if (!body || !signature) return null;
  const expected = base64url(crypto.createHmac("sha256", secret).update(body).digest());
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function timingSafeStringEqual(a, b) {
  if (!a || !b) return false;
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

module.exports = {
  OAUTH_COOKIE,
  createPkcePair,
  createState,
  signPayload,
  verifyPayload,
  timingSafeStringEqual,
};
