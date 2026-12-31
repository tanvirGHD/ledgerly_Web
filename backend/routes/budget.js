"use strict";

const express = require("express");
const mongoose = require("mongoose");
const requireAuth = require("../middleware/auth");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const { ApiError, asyncHandler } = require("../lib/errors");
const { parse, requireObjectId, schemas } = require("../lib/validation");

const router = express.Router();
router.use(requireAuth);

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function monthRange(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  return [new Date(y, m - 1, 1), new Date(y, m, 0, 23, 59, 59, 999)];
}

// GET /api/budgets?month=YYYY-MM -> budgets plus computed "spent" for that month
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { month = currentMonthKey() } = parse(schemas.budgetQuery, req.query);
    const [start, end] = monthRange(month);
    const [budgets, spentAgg] = await Promise.all([
      Budget.find({ owner: req.userId, month }).sort({ category: 1 }),
      Transaction.aggregate([
        {
          $match: {
            owner: new mongoose.Types.ObjectId(req.userId),
            type: "expense",
            date: { $gte: start, $lte: end },
          },
        },
        { $group: { _id: "$category", spent: { $sum: "$amount" } } },
      ]),
    ]);

    const spentByCategory = {};
    let totalSpent = 0;
    for (const row of spentAgg) {
      spentByCategory[row._id] = row.spent;
      totalSpent += row.spent;
    }

    res.json({
      month,
      budgets: budgets.map((b) => ({
        ...b.toObject(),
        spent: b.category ? spentByCategory[b.category] || 0 : totalSpent,
      })),
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { month, category, limit } = parse(schemas.budget, req.body);
    const budget = await Budget.findOneAndUpdate(
      { owner: req.userId, month, category: category || null },
      { $set: { limit }, $setOnInsert: { owner: req.userId, month, category: category || null } },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(201).json({ budget });
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "budget id");
    const { month, category, limit } = parse(schemas.budget, req.body);
    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: { month, category: category || null, limit } },
      { new: true, runValidators: true }
    );
    if (!budget) throw new ApiError(404, "Budget not found");
    res.json({ budget });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "budget id");
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!budget) throw new ApiError(404, "Budget not found");
    res.json({ message: "Deleted" });
  })
);

module.exports = router;
