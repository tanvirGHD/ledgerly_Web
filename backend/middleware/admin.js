"use strict";

const { isAdminUser } = require("../lib/adminAccess");

/**
 * Gate for every /api/admin route. Must run after requireAuth (which loads
 * req.user from the database); if it runs without an authenticated user it
 * still fails closed with 401 rather than trusting anything from the client.
 */
function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: "Not authenticated" });
  const config = req.app && req.app.locals ? req.app.locals.config : undefined;
  if (!isAdminUser(req.user, config)) {
    return res.status(403).json({ message: "Admin access required" });
  }
  return next();
}

module.exports = requireAdmin;
module.exports.requireAdmin = requireAdmin;
module.exports.isAdminUser = isAdminUser;
