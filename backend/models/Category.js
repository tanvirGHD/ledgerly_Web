"use strict";

const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    normalizedName: { type: String, trim: true, lowercase: true, maxlength: 80 },
    type: { type: String, enum: ["income", "expense"], required: true },
    isDefault: { type: Boolean, default: false },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

categorySchema.pre("validate", function setNormalizedName(next) {
  if (this.name) this.normalizedName = this.name.trim().toLowerCase();
  next();
});

// One category name per type per owner; defaults are unique per type.
// Legacy rows without normalizedName must be backfilled/deduped before these
// indexes are built (scripts/ensure-indexes.js reports duplicates).
categorySchema.index(
  { owner: 1, type: 1, normalizedName: 1 },
  { unique: true, partialFilterExpression: { owner: { $type: "objectId" } } }
);
categorySchema.index(
  { type: 1, normalizedName: 1 },
  { unique: true, partialFilterExpression: { isDefault: true } }
);

module.exports = mongoose.models.Category || mongoose.model("Category", categorySchema);
