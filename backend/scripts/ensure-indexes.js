"use strict";

/**
 * Build database indexes explicitly, after checking legacy data that would
 * block the new unique indexes. Run once per environment:
 *   cd backend && npm run db:indexes
 * It never deletes or rewrites user data; duplicates are reported for a
 * human to resolve first.
 */
require("dotenv").config();

const { loadConfig } = require("../config/env");
const { connectDb, disconnectDb } = require("../lib/db");
const Category = require("../models/Category");

async function main() {
  const config = loadConfig();
  await connectDb(config);

  // Backfill normalizedName on legacy category rows.
  const legacy = await Category.find({
    $or: [{ normalizedName: { $exists: false } }, { normalizedName: null }, { normalizedName: "" }],
  });
  for (const category of legacy) {
    category.normalizedName = category.name.trim().toLowerCase();
    await category.save();
  }
  if (legacy.length) console.log(`Backfilled normalizedName on ${legacy.length} categories.`);

  const duplicates = await Category.aggregate([
    {
      $group: {
        _id: { owner: "$owner", isDefault: "$isDefault", type: "$type", normalizedName: "$normalizedName" },
        count: { $sum: 1 },
        ids: { $push: "$_id" },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ]);
  if (duplicates.length) {
    console.error("Duplicate categories must be merged/removed before unique indexes can be built:");
    for (const dup of duplicates) console.error(JSON.stringify(dup));
    process.exitCode = 1;
    await disconnectDb();
    return;
  }

  const models = [
    require("../models/User"),
    require("../models/Transaction"),
    require("../models/Salary"),
    require("../models/Budget"),
    require("../models/Category"),
    require("../models/Goal"),
  ];
  for (const model of models) {
    await model.createIndexes();
    console.log(`Indexes ready: ${model.modelName}`);
  }
  await disconnectDb();
}

main().catch(async (err) => {
  console.error(err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
