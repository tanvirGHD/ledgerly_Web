"use strict";

const { z } = require("zod");
const mongoose = require("mongoose");
const { ApiError } = require("./errors");

const CURRENCIES = ["BDT", "USD", "EUR", "GBP", "INR", "JPY", "CAD", "AUD", "CNY", "SGD", "AED"];
const PAYMENT_METHODS = ["cash", "card", "bank_transfer", "upi", "other"];

function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    const first = result.error.issues[0];
    const field = first.path.join(".");
    throw new ApiError(400, field ? `${field}: ${first.message}` : first.message, "VALIDATION_ERROR");
  }
  return result.data;
}

function requireObjectId(value, label = "id") {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new ApiError(400, `Invalid ${label}`, "VALIDATION_ERROR");
  }
  return value;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");
const money = z.coerce.number().finite().min(0).max(1_000_000_000_000);
const positiveMoney = z.coerce.number().finite().gt(0, "Amount must be greater than zero").max(1_000_000_000_000);
const dateValue = z.coerce
  .date()
  .refine((d) => d.getFullYear() >= 2000 && d.getFullYear() <= 2100, "Enter a valid date");
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must use YYYY-MM format");
const shortText = (max = 120) => z.string().trim().min(1).max(max);
const optionalText = (max = 500) => z.string().trim().max(max).optional().default("");

const schemas = {
  signup: z.object({
    displayName: shortText(80),
    email,
    password,
    currency: z.enum(CURRENCIES).optional().default("BDT"),
  }).strict(),
  signin: z.object({ email, password: z.string().min(1).max(128) }).strict(),
  forgotPassword: z.object({ email }).strict(),
  resetPassword: z.object({ token: z.string().min(20).max(200), newPassword: password }).strict(),
  updateProfile: z.object({
    displayName: shortText(80).optional(),
    currency: z.enum(CURRENCIES).optional(),
  }).strict().refine((v) => Object.keys(v).length > 0, "Nothing to update"),
  changePassword: z.object({
    currentPassword: z.string().max(128).optional(),
    newPassword: password,
  }).strict(),
  deleteAccount: z.object({
    password: z.string().max(128).optional(),
    confirmEmail: email.optional(),
  }).strict(),

  transaction: z.object({
    type: z.enum(["income", "expense"]),
    amount: positiveMoney,
    category: shortText(80),
    date: dateValue,
    paymentMethod: z.enum(PAYMENT_METHODS).optional().default("cash"),
    notes: optionalText(500),
    source: optionalText(120),
  }).strict(),
  transactionQuery: z.object({
    type: z.enum(["income", "expense"]).optional(),
    category: z.string().trim().max(80).optional(),
    from: dateValue.optional(),
    to: dateValue.optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  }).strict().refine((v) => !v.from || !v.to || v.from <= v.to, "from must be before to"),

  salary: z.object({
    source: shortText(120),
    gross: money,
    bonus: money.optional().default(0),
    deductions: money.optional().default(0),
    net: money.optional(),
    effectiveFrom: dateValue,
    effectiveTo: dateValue.nullable().optional().default(null),
    notes: optionalText(500),
  }).strict().superRefine((v, ctx) => {
    const computed = Math.round((v.gross + v.bonus - v.deductions) * 100) / 100;
    if (computed < 0) ctx.addIssue({ code: "custom", path: ["deductions"], message: "Deductions cannot exceed gross plus bonus" });
    if (v.net !== undefined && Math.abs(v.net - computed) > 0.01) {
      ctx.addIssue({ code: "custom", path: ["net"], message: "Net must equal gross + bonus - deductions" });
    }
    if (v.effectiveTo && v.effectiveTo < v.effectiveFrom) {
      ctx.addIssue({ code: "custom", path: ["effectiveTo"], message: "End date must be after the start date" });
    }
  }),
  postSalary: z.object({ month: month.optional() }).strict(),

  budgetQuery: z.object({ month: month.optional() }).strict(),
  budget: z.object({
    month,
    category: z.string().trim().max(80).nullable().optional().default(null),
    limit: positiveMoney,
  }).strict(),

  category: z.object({ name: shortText(80), type: z.enum(["income", "expense"]) }).strict(),

  reportRange: z.object({ range: z.enum(["7d", "4w", "6m", "year"]).optional().default("7d") }).strict(),

  goal: z.object({
    name: shortText(100),
    targetAmount: positiveMoney,
    savedAmount: money.optional().default(0),
    deadline: dateValue.nullable().optional().default(null),
    category: z.string().trim().max(80).optional().default(""),
    icon: z.string().trim().max(40).optional().default("target"),
    notes: optionalText(500),
  }).strict(),
  goalUpdate: z.object({
    name: shortText(100).optional(),
    targetAmount: positiveMoney.optional(),
    savedAmount: money.optional(),
    deadline: dateValue.nullable().optional(),
    category: z.string().trim().max(80).optional(),
    icon: z.string().trim().max(40).optional(),
    notes: z.string().trim().max(500).optional(),
    status: z.enum(["active", "completed", "archived"]).optional(),
  }).strict().refine((v) => Object.keys(v).length > 0, "Nothing to update"),
  contribute: z.object({ amount: positiveMoney }).strict(),
};

module.exports = { parse, requireObjectId, escapeRegExp, schemas, CURRENCIES, PAYMENT_METHODS };
