"use strict";

const jwt = require("jsonwebtoken");

function signSessionToken(user, config) {
  return jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion || 0 },
    config.jwtSecret,
    { expiresIn: "14d", algorithm: "HS256" }
  );
}

function cookieOptions(config, overrides = {}) {
  return {
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: config.cookie.sameSite,
    path: "/",
    maxAge: config.cookie.maxAgeMs,
    ...overrides,
  };
}

function setSessionCookie(res, user, config) {
  res.cookie(config.cookie.name, signSessionToken(user, config), cookieOptions(config));
}

function clearSessionCookie(res, config) {
  const { maxAge, ...options } = cookieOptions(config);
  res.clearCookie(config.cookie.name, options);
}

function readSessionToken(req, config) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice(7).trim();
  return req.cookies?.[config.cookie.name] || null;
}

module.exports = { signSessionToken, cookieOptions, setSessionCookie, clearSessionCookie, readSessionToken };
