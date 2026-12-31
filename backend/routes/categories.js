"use strict";

const express = require("express");
const requireAuth = require("../middleware/auth");
const Category = require("../models/Category");
const { ApiError, asyncHandler } = require("../lib/errors");
const { parse, requireObjectId, schemas } = require("../lib/validation");

const router = express.Router();
router.use(requireAuth);

// List default + this user's own categories
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const categories = await Category.find({
      $or: [{ isDefault: true }, { owner: req.userId }],
    }).sort({ isDefault: -1, type: 1, name: 1 });
    res.json({ categories });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { name, type } = parse(schemas.category, req.body);
    const normalizedName = name.toLowerCase();
    const duplicate = await Category.findOne({
      type,
      normalizedName,
      $or: [{ isDefault: true }, { owner: req.userId }],
    });
    // Legacy default rows may not have normalizedName yet; check by name too.
    const legacyDuplicate =
      duplicate ||
      (await Category.findOne({
        type,
        name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
        $or: [{ isDefault: true }, { owner: req.userId }],
      }));
    if (legacyDuplicate) throw new ApiError(409, "That category already exists");
    const category = await Category.create({ name, normalizedName, type, owner: req.userId, isDefault: false });
    res.status(201).json({ category });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    requireObjectId(req.params.id, "category id");
    const category = await Category.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!category) throw new ApiError(404, "Category not found or cannot be removed");
    res.json({ message: "Deleted" });
  })
);

module.exports = router;
