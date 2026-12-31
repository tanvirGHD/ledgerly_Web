"use strict";

const mongoose = require("mongoose");

const budgetSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    category: { type: String, default: null, trim: true, maxlength: 80 },
    limit: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

budgetSchema.index({ owner: 1, month: 1, category: 1 }, { unique: true });

module.exports = mongoose.models.Budget || mongoose.model("Budget", budgetSchema);
