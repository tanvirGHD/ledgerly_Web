"use strict";

/**
 * Single source of truth for "is this user an admin?".
 *
 * A user is an admin when EITHER:
 *  - their stored role is "admin", OR
 *  - their (lowercased) email is in the ADMIN_EMAILS allowlist from config.
 *
 * This is only ever evaluated server-side against the authenticated user
 * record loaded from the database — never against client-supplied data.
 */
function isAdminUser(user, config) {
  if (!user) return false;
  if (user.role === "admin") return true;
  const allowlist = (config && config.adminEmails) || [];
  if (!user.email || allowlist.length === 0) return false;
  return allowlist.includes(String(user.email).trim().toLowerCase());
}

module.exports = { isAdminUser };
