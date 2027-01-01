"use strict";

const { isAdminUser } = require("./adminAccess");

function toPublicUser(user, config) {
  return {
    id: user._id,
    displayName: user.displayName,
    email: user.email,
    currency: user.currency,
    role: user.role || "user",
    // Lets the frontend show/hide the admin link. The API still enforces
    // admin access server-side on every /api/admin route.
    isAdmin: isAdminUser(user, config),
    avatarUrl: user.avatarUrl || null,
    hasPassword: Boolean(user.passwordHash),
    hasGoogle: Boolean(user.googleId),
    createdAt: user.createdAt,
  };
}

function toPublicGoal(goal) {
  const obj = typeof goal.toObject === "function" ? goal.toObject() : { ...goal };
  const target = Number(obj.targetAmount || 0);
  const saved = Number(obj.savedAmount || 0);
  obj.progressPercent = target > 0 ? Math.min(100, Math.round((saved / target) * 1000) / 10) : 0;
  obj.remainingAmount = Math.max(0, Math.round((target - saved) * 100) / 100);
  return obj;
}

module.exports = { toPublicUser, toPublicGoal };
