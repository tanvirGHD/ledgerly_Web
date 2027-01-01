"use strict";

/**
 * Single source of truth for "is this user an admin?".
 *
 * Admin is restricted to exactly one account: the owner,
 * tanvirdev105@gmail.com. Stored role and the ADMIN_EMAILS env allowlist
 * deliberately grant NOTHING — a user whose role is "admin" or whose email
 * appears in ADMIN_EMAILS is still not an admin unless the email is the
 * owner's. This is only ever evaluated server-side against the
 * authenticated user record loaded from the database — never against
 * client-supplied data.
 */
const OWNER_EMAIL = "tanvirdev105@gmail.com";

function isAdminUser(user) {
  if (!user || !user.email) return false;
  return String(user.email).trim().toLowerCase() === OWNER_EMAIL;
}

module.exports = { isAdminUser, OWNER_EMAIL };
