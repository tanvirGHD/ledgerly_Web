"use strict";

const express = require("express");
const mongoose = require("mongoose");
const requireAuth = require("../middleware/auth");
const Transaction = require("../models/Transaction");
const { ApiError, asyncHandler } = require("../lib/errors");
const { parse, requireObjectId, escapeRegExp, schemas } = require("../lib/validation");
const { csvRow } = require("../lib/csv");

const router = express.Router();
router.use(requireAuth);

function buildFilter(owner, query) {
  const filter = { owner: new mongoose.Types.ObjectId(owner) };
  if (query.type) filter.type = query.type;
  if (query.category) filter.category = query.category;
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = query.from;
    if (query.to) {
      const end = new Date(query.to);
      // A bare date from the UI means "through the end of that day".
      if (end.getUTCHours() === 0 && end.getUTCMinutes() === 0) end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  if (query.search) {
    const re = new RegExp(escapeRegExp(query.search), "i");
    filter.$or = [{ notes: re }, { source: re }, { category: re }];
  }
  return filter;
}

router.get(
  "/export.csv",
  asyncHandler(async (req, res) => {
    const query = parse(schemas.transactionQuery, req.query);
    const filter = buildFilter(req.userId, query);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="ledgerly-transactions.csv"');
    res.write(`${csvRow(["Date", "Type", "Amount", "Category", "Payment Method", "Notes", "Source"])}\n`);
    const cursor = Transaction.find(filter).sort({ date: 1, createdAt: 1 }).lean().cursor();
    for await (const t of cursor) {
      res.write(
        `${csvRow([
          new Date(t.date).toISOString().slice(0, 10),
          t.type,
          t.amount,
          t.category,
          t.paymentMethod,
          t.notes || "",
          t.source || "",
        ])}\n`
      );
    }
    res.end();
  })
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = parse(schemas.transactionQuery, req.query);
    const filter = buildFilter(req.userId, query);
    const skip = (query.page - 1) * query.limit;

    const [transactions, total, totalsAgg] = await Promise.all([
      Transaction.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(query.limit),
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
    ]);

    const totals = { income: 0, expense: 0, count: total };
    for (const row of totalsAgg) totals[row._id] = row.total;

    res.json({
      transactions,
      totals,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = parse(schemas.transaction, req.body);
    const transaction = await Transaction.create({ ...data, owner: req.userId });
    res.status(201).json({ transaction });
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "transaction id");
    const data = parse(schemas.transaction, req.body);
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!transaction) throw new ApiError(404, "Transaction not found");
    res.json({ transaction });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "transaction id");
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!transaction) throw new ApiError(404, "Transaction not found");
    res.json({ message: "Deleted" });
  })
);

module.exports = router;
