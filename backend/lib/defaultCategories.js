"use strict";

const Category = require("../models/Category");

const DEFAULT_CATEGORIES = [
  { name: "Food", type: "expense" },
  { name: "Rent", type: "expense" },
  { name: "Shopping", type: "expense" },
  { name: "Bills", type: "expense" },
  { name: "Medical", type: "expense" },
  { name: "Transport", type: "expense" },
  { name: "Entertainment", type: "expense" },
  { name: "Others", type: "expense" },
  { name: "Salary", type: "income" },
  { name: "Freelance", type: "income" },
  { name: "Other Income", type: "income" },
];

async function ensureDefaultCategories() {
  await Promise.all(
    DEFAULT_CATEGORIES.map((category) =>
      Category.updateOne(
        { isDefault: true, type: category.type, normalizedName: category.name.toLowerCase() },
        {
          $setOnInsert: {
            ...category,
            normalizedName: category.name.toLowerCase(),
            isDefault: true,
            owner: null,
          },
        },
        { upsert: true }
      ).catch((err) => {
        // Concurrent first signups can race the unique index; that is fine.
        if (err.code !== 11000) throw err;
      })
    )
  );
}

module.exports = { DEFAULT_CATEGORIES, ensureDefaultCategories };
