"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const requireAuth = require("../middleware/auth");
const { ApiError, asyncHandler } = require("../lib/errors");
const { parse, schemas } = require("../lib/validation");
const { toPublicUser, toPublicGoal } = require("../lib/serializers");
const { clearSessionCookie } = require("../lib/session");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Salary = require("../models/Salary");
const Budget = require("../models/Budget");
const Category = require("../models/Category");
const Goal = require("../models/Goal");

const router = express.Router();
router.use(requireAuth);

router.get(
  "/export",
  asyncHandler(async (req, res) => {
    const owner = req.userId;
    const [transactions, salaries, budgets, categories, goals] = await Promise.all([
      Transaction.find({ owner }).sort({ date: 1 }).lean(),
      Salary.find({ owner }).sort({ effectiveFrom: 1 }).lean(),
      Budget.find({ owner }).sort({ month: 1 }).lean(),
      Category.find({ owner }).sort({ name: 1 }).lean(),
      Goal.find({ owner }).sort({ createdAt: 1 }).lean(),
    ]);
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", 'attachment; filename="ledgerly-export.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      user: toPublicUser(req.user, req.app.locals.config),
      transactions,
      salaries,
      budgets,
      categories,
      goals: goals.map(toPublicGoal),
    });
  })
);

router.delete(
  "/",
  asyncHandler(async (req, res) => {
    const { password, confirmEmail } = parse(schemas.deleteAccount, req.body);
    const user = req.user;
    if (user.passwordHash) {
      if (!password || !(await bcrypt.compare(password, user.passwordHash))) {
        throw new ApiError(400, "Enter your password to confirm account deletion");
      }
    } else if (!confirmEmail || confirmEmail !== user.email) {
      throw new ApiError(400, "Type your account email to confirm account deletion");
    }

    const owner = req.userId;
    await Promise.all([
      Transaction.deleteMany({ owner }),
      Salary.deleteMany({ owner }),
      Budget.deleteMany({ owner }),
      Category.deleteMany({ owner }),
      Goal.deleteMany({ owner }),
    ]);
    await User.findByIdAndDelete(owner);
    clearSessionCookie(res, req.app.locals.config);
    res.json({ message: "Your account and data have been deleted" });
  })
);

module.exports = router;
