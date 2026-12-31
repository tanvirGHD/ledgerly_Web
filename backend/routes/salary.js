"use strict";

const express = require("express");
const requireAuth = require("../middleware/auth");
const Salary = require("../models/Salary");
const Transaction = require("../models/Transaction");
const { ApiError, asyncHandler } = require("../lib/errors");
const { parse, requireObjectId, schemas } = require("../lib/validation");

const router = express.Router();
router.use(requireAuth);

function withComputedNet(data) {
  const net = Math.round((data.gross + data.bonus - data.deductions) * 100) / 100;
  return { ...data, net };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const salaries = await Salary.find({ owner: req.userId }).sort({ effectiveFrom: -1 });
    res.json({ salaries });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = withComputedNet(parse(schemas.salary, req.body));
    const salary = await Salary.create({ ...data, owner: req.userId });
    res.status(201).json({ salary });
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "salary id");
    const data = withComputedNet(parse(schemas.salary, req.body));
    const salary = await Salary.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!salary) throw new ApiError(404, "Salary not found");
    res.json({ salary });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "salary id");
    const salary = await Salary.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!salary) throw new ApiError(404, "Salary not found");
    res.json({ message: "Deleted" });
  })
);

// Post this salary's net amount as an income transaction for a month
// (defaults to the current month; skips if already posted for that month).
router.post(
  "/:id/post-to-month",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "salary id");
    const { month } = parse(schemas.postSalary, req.body);
    const now = new Date();
    const monthKey =
      month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    // Atomically claim the month so double-clicks cannot post twice.
    const salary = await Salary.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId, postedMonths: { $ne: monthKey } },
      { $push: { postedMonths: monthKey } },
      { new: true }
    );
    if (!salary) {
      const exists = await Salary.exists({ _id: req.params.id, owner: req.userId });
      if (!exists) throw new ApiError(404, "Salary not found");
      throw new ApiError(409, "This salary has already been posted for this month");
    }
    if (salary.net <= 0) {
      await Salary.updateOne({ _id: salary._id }, { $pull: { postedMonths: monthKey } });
      throw new ApiError(400, "Net salary must be greater than zero to post it as income");
    }

    const [year, monthNumber] = monthKey.split("-").map(Number);
    try {
      const transaction = await Transaction.create({
        owner: req.userId,
        type: "income",
        amount: salary.net,
        category: "Salary",
        date: new Date(year, monthNumber - 1, 1),
        paymentMethod: "bank_transfer",
        source: salary.source,
        notes: `Monthly salary for ${monthKey}`,
      });
      res.status(201).json({ transaction, salary });
    } catch (err) {
      await Salary.updateOne({ _id: salary._id }, { $pull: { postedMonths: monthKey } });
      throw err;
    }
  })
);

module.exports = router;
