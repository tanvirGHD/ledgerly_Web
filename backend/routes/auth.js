"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const requireAuth = require("../middleware/auth");
const { ApiError, asyncHandler } = require("../lib/errors");
const { parse, schemas } = require("../lib/validation");
const { toPublicUser } = require("../lib/serializers");
const { setSessionCookie, clearSessionCookie } = require("../lib/session");
const { ensureDefaultCategories } = require("../lib/defaultCategories");
const { sendPasswordResetEmail } = require("../lib/mailer");
const {
  OAUTH_COOKIE,
  createPkcePair,
  createState,
  signPayload,
  verifyPayload,
  timingSafeStringEqual,
} = require("../lib/oauth");

const router = express.Router();
const BCRYPT_COST = 12;
// Compared against when an account does not exist (or has no password) so
// sign-in timing does not reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("ledgerly-timing-equalisation", BCRYPT_COST);

const configOf = (req) => req.app.locals.config;

// Best-effort activity stamp for admin stats; never block or fail sign-in.
async function recordLogin(user) {
  user.lastLoginAt = new Date();
  try {
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: user.lastLoginAt } });
  } catch { /* activity tracking must not break authentication */ }
}

/* ---------------- Google OAuth (authorization code + state + PKCE) ---------------- */

router.get("/google", (req, res) => {
  const config = configOf(req);
  if (!config.google.enabled) {
    return res.redirect(`${config.clientUrl}/auth?oauth=unavailable`);
  }
  const state = createState();
  const { verifier, challenge } = createPkcePair();
  const payload = signPayload({ state, verifier, exp: Date.now() + 10 * 60 * 1000 }, config.jwtSecret);
  res.cookie(OAUTH_COOKIE, payload, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 10 * 60 * 1000,
  });
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

router.get(
  "/google/callback",
  asyncHandler(async (req, res) => {
    const config = configOf(req);
    const fail = (code) => res.redirect(`${config.clientUrl}/auth?oauth=${code}`);
    res.clearCookie(OAUTH_COOKIE, { httpOnly: true, sameSite: "lax", path: "/api/auth/google" });

    if (!config.google.enabled) return fail("unavailable");
    if (req.query.error) return fail(req.query.error === "access_denied" ? "cancelled" : "failed");
    if (!req.query.code || !req.query.state) return fail("failed");

    const stored = verifyPayload(req.cookies?.[OAUTH_COOKIE], config.jwtSecret);
    if (!stored || stored.exp < Date.now() || !timingSafeStringEqual(stored.state, req.query.state)) {
      return fail("invalid_state");
    }

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: String(req.query.code),
        client_id: config.google.clientId,
        client_secret: config.google.clientSecret,
        redirect_uri: config.google.redirectUri,
        grant_type: "authorization_code",
        code_verifier: stored.verifier,
      }),
    });
    const tokens = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokens.access_token) return fail("failed");

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileResponse.json().catch(() => ({}));
    if (!profileResponse.ok || !profile.sub || !profile.email) return fail("failed");
    const emailVerified = profile.email_verified === true || profile.email_verified === "true";
    if (!emailVerified) return fail("unverified_email");

    const email = String(profile.email).toLowerCase();
    let user = await User.findOne({ googleId: profile.sub });
    if (!user) {
      const byEmail = await User.findOne({ email });
      if (byEmail && byEmail.googleId && byEmail.googleId !== profile.sub) return fail("conflict");
      if (byEmail) {
        // Linking is safe here: Google has verified ownership of this email.
        byEmail.googleId = profile.sub;
        if (!byEmail.avatarUrl && profile.picture) byEmail.avatarUrl = profile.picture;
        user = await byEmail.save();
      } else {
        user = await User.create({
          displayName: profile.name || email.split("@")[0],
          email,
          passwordHash: null,
          googleId: profile.sub,
          avatarUrl: profile.picture || null,
        });
        await ensureDefaultCategories();
      }
    } else if (profile.picture && user.avatarUrl !== profile.picture) {
      user.avatarUrl = profile.picture;
      await user.save();
    }

    await recordLogin(user);
    setSessionCookie(res, user, config);
    return res.redirect(`${config.clientUrl}/dashboard`);
  })
);

/* ---------------- Email + password ---------------- */

router.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const config = configOf(req);
    const { displayName, email, password, currency } = parse(schemas.signup, req.body);
    const existing = await User.findOne({ email });
    if (existing) throw new ApiError(409, "An account with this email already exists. Try signing in instead.");

    const user = await User.create({
      displayName,
      email,
      passwordHash: await bcrypt.hash(password, BCRYPT_COST),
      currency,
      lastLoginAt: new Date(),
    });
    await ensureDefaultCategories();
    setSessionCookie(res, user, config);
    res.status(201).json({ user: toPublicUser(user, config) });
  })
);

router.post(
  "/signin",
  asyncHandler(async (req, res) => {
    const config = configOf(req);
    const { email, password } = parse(schemas.signin, req.body);
    const user = await User.findOne({ email });
    const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
    if (!user || !user.passwordHash || !ok) {
      throw new ApiError(401, "Invalid email or password");
    }
    await recordLogin(user);
    setSessionCookie(res, user, config);
    res.json({ user: toPublicUser(user, config) });
  })
);

router.post("/logout", (req, res) => {
  clearSessionCookie(res, configOf(req));
  res.json({ message: "Signed out" });
});

router.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    const config = configOf(req);
    const { email } = parse(schemas.forgotPassword, req.body);
    // Always the same response, and the reset token is only ever emailed —
    // never returned by the API.
    const generic = {
      message: "If an account exists for that email, password reset instructions are on their way.",
    };
    const user = await User.findOne({ email });
    if (user && config.smtp.enabled) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();
      const resetUrl = `${config.clientUrl}/auth?mode=reset&token=${resetToken}`;
      try {
        await sendPasswordResetEmail(config, user, resetUrl);
      } catch (err) {
        console.error("Failed to send password reset email:", err.message);
      }
    } else if (user && !config.smtp.enabled) {
      console.warn("Password reset requested but SMTP is not configured; no email was sent.");
    }
    res.json(generic);
  })
);

router.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const { token, newPassword } = parse(schemas.resetPassword, req.body);
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    res.json({ message: "Password reset. Sign in with your new password." });
  })
);

/* ---------------- Current user ---------------- */

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user, configOf(req)) });
});

router.patch(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const updates = parse(schemas.updateProfile, req.body);
    Object.assign(req.user, updates);
    await req.user.save();
    res.json({ user: toPublicUser(req.user, configOf(req)) });
  })
);

router.post(
  "/change-password",
  requireAuth,
  asyncHandler(async (req, res) => {
    const config = configOf(req);
    const { currentPassword, newPassword } = parse(schemas.changePassword, req.body);
    const user = req.user;
    if (user.passwordHash) {
      if (!currentPassword) throw new ApiError(400, "Enter your current password");
      const ok = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!ok) throw new ApiError(400, "Current password is incorrect");
      if (await bcrypt.compare(newPassword, user.passwordHash)) {
        throw new ApiError(400, "Choose a password different from your current one");
      }
    }
    // Google-only accounts reach here without a current password: this sets one.
    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    // Keep this device signed in; every other session is now invalid.
    setSessionCookie(res, user, config);
    res.json({ message: "Password updated", user: toPublicUser(user, config) });
  })
);

module.exports = router;
