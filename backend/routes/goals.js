"use strict";

const express = require("express");
const requireAuth = require("../middleware/auth");
const Goal = require("../models/Goal");
const { ApiError, asyncHandler } = require("../lib/errors");
const { parse, requireObjectId, schemas } = require("../lib/validation");
const { toPublicGoal } = require("../lib/serializers");

const router = express.Router();
router.use(requireAuth);

function deriveStatus(goal) {
  if (goal.status === "archived") return "archived";
  return goal.savedAmount >= goal.targetAmount && goal.targetAmount > 0 ? "completed" : "active";
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const goals = await Goal.find({ owner: req.userId }).sort({ status: 1, deadline: 1, createdAt: -1 });
    res.json({ goals: goals.map(toPublicGoal) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = parse(schemas.goal, req.body);
    const goal = new Goal({ ...data, owner: req.userId });
    goal.status = deriveStatus(goal);
    await goal.save();
    res.status(201).json({ goal: toPublicGoal(goal) });
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "goal id");
    const data = parse(schemas.goalUpdate, req.body);
    const goal = await Goal.findOne({ _id: req.params.id, owner: req.userId });
    if (!goal) throw new ApiError(404, "Goal not found");
    Object.assign(goal, data);
    if (data.status === undefined) goal.status = deriveStatus(goal);
    await goal.save();
    res.json({ goal: toPublicGoal(goal) });
  })
);

router.post(
  "/:id/contribute",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "goal id");
    const { amount } = parse(schemas.contribute, req.body);
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $inc: { savedAmount: amount } },
      { new: true }
    );
    if (!goal) throw new ApiError(404, "Goal not found");
    const status = deriveStatus(goal);
    if (status !== goal.status) {
      goal.status = status;
      await goal.save();
    }
    res.json({ goal: toPublicGoal(goal) });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "goal id");
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!goal) throw new ApiError(404, "Goal not found");
    res.json({ message: "Deleted" });
  })
);

module.exports = router;
