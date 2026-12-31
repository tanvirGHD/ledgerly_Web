"use strict";

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { readSessionToken } = require("../lib/session");

module.exports = async function requireAuth(req, res, next) {
  try {
    const config = req.app.locals.config;
    const token = readSessionToken(req, config);
    if (!token) return res.status(401).json({ message: "Not authenticated" });

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
    } catch {
      return res.status(401).json({ message: "Invalid or expired session" });
    }
    // Sessions issued before the production upgrade have no tokenVersion
    // claim; require a fresh sign-in rather than trusting legacy tokens.
    if (typeof payload.tv !== "number" || !payload.sub) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }

    const user = await User.findById(payload.sub);
    if (!user || (user.tokenVersion || 0) !== payload.tv) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }
    req.user = user;
    req.userId = user._id.toString();
    return next();
  } catch (err) {
    return next(err);
  }
};
