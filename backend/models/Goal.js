"use strict";

const mongoose = require("mongoose");

const goalSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    targetAmount: { type: Number, required: true, min: 0 },
    savedAmount: { type: Number, default: 0, min: 0 },
    deadline: { type: Date, default: null },
    category: { type: String, trim: true, default: "", maxlength: 80 },
    icon: { type: String, trim: true, default: "target", maxlength: 40 },
    notes: { type: String, trim: true, default: "", maxlength: 500 },
    status: { type: String, enum: ["active", "completed", "archived"], default: "active" },
  },
  { timestamps: true }
);

goalSchema.index({ owner: 1, status: 1, deadline: 1 });

module.exports = mongoose.models.Goal || mongoose.model("Goal", goalSchema);
