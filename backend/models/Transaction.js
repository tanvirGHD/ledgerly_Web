"use strict";

const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["income", "expense"], required: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    date: { type: Date, required: true },
    paymentMethod: {
      type: String,
      enum: ["cash", "card", "bank_transfer", "upi", "other"],
      default: "cash",
    },
    notes: { type: String, trim: true, default: "", maxlength: 500 },
    source: { type: String, trim: true, default: "", maxlength: 120 },
  },
  { timestamps: true }
);

transactionSchema.index({ owner: 1, date: -1, createdAt: -1 });
transactionSchema.index({ owner: 1, type: 1, date: -1 });
transactionSchema.index({ owner: 1, category: 1, date: -1 });

module.exports = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);
