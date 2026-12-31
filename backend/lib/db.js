"use strict";

const mongoose = require("mongoose");

// Index creation is an explicit operational step (see scripts/ensure-indexes.js)
// so a legacy database with duplicate categories cannot fail app startup
// while unique indexes are being built.
mongoose.set("autoIndex", false);

let connectionPromise = null;

async function connectDb(config) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!config.mongoUri) {
    throw new Error("MONGODB_URI is not configured. Copy backend/.env.example to backend/.env and fill it in.");
  }
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(config.mongoUri, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 20000,
        // Small pool per serverless instance protects Atlas connection
        // limits when many instances run concurrently.
        maxPoolSize: 5,
        minPoolSize: 0,
        maxIdleTimeMS: 10000,
      })
      .then(() => mongoose.connection)
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }
  return connectionPromise;
}

async function disconnectDb() {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

module.exports = { connectDb, disconnectDb, mongoose };
