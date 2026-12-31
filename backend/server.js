"use strict";

require("dotenv").config();

const { loadConfig } = require("./config/env");
const { createApp } = require("./app");
const { connectDb, disconnectDb } = require("./lib/db");

async function start() {
  const config = loadConfig();
  await connectDb(config);
  const app = createApp(config);
  const server = app.listen(config.port, () => {
    console.log(`Ledgerly API running on port ${config.port} (${config.nodeEnv})`);
  });

  server.headersTimeout = 30000;
  server.requestTimeout = 25000;
  server.keepAliveTimeout = 5000;

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down…`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  return server;
}

if (require.main === module) {
  start().catch((err) => {
    console.error(`Failed to start Ledgerly API: ${err.message}`);
    process.exit(1);
  });
}

module.exports = { start };
