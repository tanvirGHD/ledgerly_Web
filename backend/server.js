"use strict";

require("dotenv").config();

const { loadConfig } = require("./config/env");
const { createApp } = require("./app");
const { connectDb, disconnectDb } = require("./lib/db");

// One app instance serves both runtimes:
// - `node server.js` (local / traditional hosting) listens on a port.
// - Serverless hosts (Vercel's Express preset) import this file and invoke
//   the exported app as the request handler, so the app itself must be the
//   export — exporting only a start() function breaks invocation.
const config = loadConfig();
const app = createApp(config);

async function start() {
  await connectDb(config);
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

module.exports = app;
module.exports.app = app;
module.exports.start = start;
module.exports.default = app;
