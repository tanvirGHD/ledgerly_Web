"use strict";

const nodemailer = require("nodemailer");

function createTransport(config) {
  if (!config.smtp.enabled) return null;
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
}

async function sendPasswordResetEmail(config, user, resetUrl) {
  const transport = createTransport(config);
  if (!transport) return false;
  await transport.sendMail({
    from: config.smtp.from,
    to: user.email,
    subject: "Reset your Ledgerly password",
    text: [
      `Hi ${user.displayName || "there"},`,
      "",
      "Use this link within 60 minutes to reset your Ledgerly password:",
      resetUrl,
      "",
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
  });
  return true;
}

module.exports = { sendPasswordResetEmail };
