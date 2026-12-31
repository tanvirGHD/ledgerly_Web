"use strict";

const mongoose = require("mongoose");

const salarySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    source: { type: String, required: true, trim: true, maxlength: 120 },
    gross: { type: Number, required: true, min: 0 },
    bonus: { type: Number, default: 0, min: 0 },
    deductions: { type: Number, default: 0, min: 0 },
    net: { type: Number, required: true, min: 0 },
    effectiveFrom: { type: Date, required: true },
    effectiveTo: { type: Date, default: null },
    notes: { type: String, trim: true, default: "", maxlength: 500 },
    postedMonths: [{ type: String }],
  },
  { timestamps: true }
);

salarySchema.index({ owner: 1, effectiveFrom: -1 });

module.exports = mongoose.models.Salary || mongoose.model("Salary", salarySchema);
