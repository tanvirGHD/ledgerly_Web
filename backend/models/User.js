"use strict";

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    displayName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Optional: Google-only accounts have no password until they set one in Settings.
    passwordHash: { type: String, default: null },
    googleId: { type: String, default: null },
    avatarUrl: { type: String, default: null, maxlength: 2048 },
    // Incremented on password change/reset to invalidate every other session.
    tokenVersion: { type: Number, default: 0 },
    resetPasswordToken: { type: String, default: null },
    resetPasswordExpires: { type: Date, default: null },
    currency: { type: String, default: "BDT", maxlength: 3 },
    role: { type: String, enum: ["admin", "user"], default: "user" },
    // Set on sign-in (email + Google); null for accounts that have not
    // signed in since this field was added. Used for admin activity stats.
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.index({ googleId: 1 }, { unique: true, sparse: true });
userSchema.index({ resetPasswordToken: 1 }, { sparse: true });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
