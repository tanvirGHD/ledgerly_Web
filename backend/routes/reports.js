"use strict";

const express = require("express");
const mongoose = require("mongoose");
const requireAuth = require("../middleware/auth");
const Transaction = require("../models/Transaction");
const Salary = require("../models/Salary");
const Goal = require("../models/Goal");
const { asyncHandler } = require("../lib/errors");
const { parse, schemas } = require("../lib/validation");
const { toPublicGoal } = require("../lib/serializers");

const router = express.Router();
router.use(requireAuth);

const sumByType = (rows) => {
  const totals = { income: 0, expense: 0 };
  for (const row of rows) totals[row._id] = row.total;
  return totals;
};

// GET /api/reports/dashboard -> KPIs, 6-month trend, category breakdown, recent, goals
router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const owner = new mongoose.Types.ObjectId(req.userId);
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const trendStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [allTimeAgg, monthAgg, trendAgg, categoryAgg, recent, activeSalary, goals] =
      await Promise.all([
        Transaction.aggregate([
          { $match: { owner } },
          { $group: { _id: "$type", total: { $sum: "$amount" } } },
        ]),
        Transaction.aggregate([
          { $match: { owner, date: { $gte: startOfMonth, $lte: endOfMonth } } },
          { $group: { _id: "$type", total: { $sum: "$amount" } } },
        ]),
        Transaction.aggregate([
          { $match: { owner, date: { $gte: trendStart, $lte: endOfMonth } } },
          {
            $group: {
              _id: { year: { $year: "$date" }, month: { $month: "$date" }, type: "$type" },
              total: { $sum: "$amount" },
            },
          },
        ]),
        Transaction.aggregate([
          { $match: { owner, type: "expense", date: { $gte: startOfMonth, $lte: endOfMonth } } },
          { $group: { _id: "$category", value: { $sum: "$amount" } } },
          { $sort: { value: -1 } },
        ]),
        Transaction.find({ owner }).sort({ date: -1, createdAt: -1 }).limit(8),
        Salary.findOne({
          owner,
          effectiveFrom: { $lte: now },
          $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
        }).sort({ effectiveFrom: -1 }),
        Goal.find({ owner, status: "active" }).sort({ deadline: 1, createdAt: 1 }).limit(3),
      ]);

    const allTime = sumByType(allTimeAgg);
    const monthTotals = sumByType(monthAgg);

    const trend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const bucket = { income: 0, expense: 0 };
      for (const row of trendAgg) {
        if (row._id.year === d.getFullYear() && row._id.month === d.getMonth() + 1) {
          bucket[row._id.type] = row.total;
        }
      }
      trend.push({
        month: d.toLocaleString("en-US", { month: "short" }),
        monthKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: d.toLocaleString("en-US", { month: "short", year: "numeric" }),
        ...bucket,
      });
    }

    res.json({
      kpis: {
        balance: allTime.income - allTime.expense,
        monthIncome: monthTotals.income,
        monthExpense: monthTotals.expense,
        monthRemaining: monthTotals.income - monthTotals.expense,
        monthlySalary: activeSalary ? activeSalary.net : 0,
      },
      trend,
      categoryBreakdown: categoryAgg.map((row) => ({ category: row._id, value: row.value })),
      recentTransactions: recent,
      goals: goals.map(toPublicGoal),
    });
  })
);

// GET /api/reports/range?range=7d|4w|6m|year
router.get(
  "/range",
  asyncHandler(async (req, res) => {
    const { range } = parse(schemas.reportRange, req.query);
    const owner = new mongoose.Types.ObjectId(req.userId);
    const now = new Date();
    let start;
    if (range === "7d") start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    else if (range === "4w") start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 27);
    else if (range === "6m") start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    else start = new Date(now.getFullYear(), 0, 1);

    const [seriesAgg, categoryAgg, totalsAgg] = await Promise.all([
      Transaction.aggregate([
        { $match: { owner, date: { $gte: start, $lte: now } } },
        {
          $group: {
            _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$date" } }, type: "$type" },
            total: { $sum: "$amount" },
          },
        },
        { $sort: { "_id.day": 1 } },
      ]),
      Transaction.aggregate([
        { $match: { owner, type: "expense", date: { $gte: start, $lte: now } } },
        { $group: { _id: "$category", value: { $sum: "$amount" } } },
        { $sort: { value: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { owner, date: { $gte: start, $lte: now } } },
        { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
    ]);

    const byDay = new Map();
    for (const row of seriesAgg) {
      if (!byDay.has(row._id.day)) byDay.set(row._id.day, { date: row._id.day, income: 0, expense: 0 });
      byDay.get(row._id.day)[row._id.type] = row.total;
    }
    const totals = { income: 0, expense: 0, count: 0 };
    for (const row of totalsAgg) {
      totals[row._id] = row.total;
      totals.count += row.count;
    }

    res.json({
      range,
      from: start.toISOString(),
      to: now.toISOString(),
      series: [...byDay.values()],
      categoryBreakdown: categoryAgg.map((row) => ({ category: row._id, value: row.value })),
      totals,
    });
  })
);

module.exports = router;
