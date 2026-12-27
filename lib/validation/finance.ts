import { z } from "zod";
import { parseRupeesToPaise } from "@/lib/format/currency";
import { toMonthStartDate } from "@/lib/format/dates";

/**
 * Maximum monetary value in paise safely representable in JavaScript
 * (`Number.MAX_SAFE_INTEGER` = 9,007,199,254,740,991) and enforced by SQL CHECKs.
 */
export const MAX_SAFE_PAISE = 9_000_000_000_000_000;
export const MIN_SAFE_PAISE = -9_000_000_000_000_000;

export function isValidIsoCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export const uuidSchema = z.uuid("Invalid identifier.");

export const transactionTypeSchema = z.enum(["income", "expense"]);

export const recurrenceFrequencySchema = z.enum([
  "daily",
  "weekly",
  "biweekly",
  "monthly",
  "yearly",
]);

export const budgetConflictStrategySchema = z.enum([
  "reject",
  "keep_target",
  "sum_limits",
]);

export const transactionSortOptionSchema = z.enum([
  "date_desc",
  "date_asc",
  "amount_desc",
  "amount_asc",
]);

export const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoCalendarDate, {
    message: "Invalid calendar date. Expected YYYY-MM-DD.",
  });

export const monthKeySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Invalid month key. Expected YYYY-MM.");

export const monthStartDateSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}-(0[1-9]|1[0-2])(?:-01)?$/,
    "Invalid budget month. Expected YYYY-MM or YYYY-MM-01.",
  )
  .transform((value) => toMonthStartDate(value));

export const positivePaiseSchema = z
  .number()
  .int("Monetary amount must be an integer in paise.")
  .positive("Amount must be greater than ₹0.00.")
  .max(MAX_SAFE_PAISE, "Amount exceeds maximum supported safe integer limit.");

export const signedPaiseSchema = z
  .number()
  .int("Monetary amount must be an integer in paise.")
  .min(MIN_SAFE_PAISE, "Amount is below minimum supported safe integer limit.")
  .max(MAX_SAFE_PAISE, "Amount exceeds maximum supported safe integer limit.");

export const rupeeInputToPositivePaiseSchema = z
  .string()
  .trim()
  .min(1, "Amount is required.")
  .transform((val, ctx) => {
    try {
      const paise = parseRupeesToPaise(val);
      if (paise <= 0 || paise > MAX_SAFE_PAISE) {
        ctx.addIssue({
          code: "custom",
          message: "Amount must be greater than ₹0.00 and within safe bounds.",
        });
        return z.NEVER;
      }
      return paise;
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message:
          error instanceof Error ? error.message : "Invalid INR amount.",
      });
      return z.NEVER;
    }
  });

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex code (e.g. #059669).");

export const createTransactionSchema = z.object({
  categoryId: uuidSchema,
  type: transactionTypeSchema,
  amountPaise: positivePaiseSchema,
  occurredOn: isoDateSchema,
  description: z
    .string()
    .trim()
    .min(1, "Description is required.")
    .max(200, "Description must be 200 characters or fewer."),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const updateTransactionSchema = createTransactionSchema.extend({
  id: uuidSchema,
});

export const transactionFiltersSchema = z.object({
  query: z.string().trim().max(120).optional(),
  type: z.union([z.literal("all"), transactionTypeSchema]).optional(),
  categoryId: z.union([z.literal("all"), uuidSchema]).optional(),
  monthKey: z.union([z.literal("all"), monthKeySchema]).optional(),
  sortBy: transactionSortOptionSchema.optional(),
});

export const upsertBudgetSchema = z.object({
  categoryId: uuidSchema,
  month: monthStartDateSchema,
  limitPaise: positivePaiseSchema,
});

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required.")
    .max(60, "Category name must be 60 characters or fewer."),
  type: transactionTypeSchema,
  color: hexColorSchema,
  icon: z
    .string()
    .trim()
    .min(1, "Icon is required.")
    .max(40, "Icon identifier is too long."),
});

export const updateCategorySchema = categoryInputSchema.extend({
  id: uuidSchema,
});

export const reassignAndDeleteCategorySchema = z
  .object({
    sourceId: uuidSchema,
    targetId: uuidSchema,
    budgetConflict: budgetConflictStrategySchema.default("reject"),
  })
  .refine((data) => data.sourceId !== data.targetId, {
    message: "Replacement category must be different from the deleted category.",
    path: ["targetId"],
  });

export const recurringRuleBaseSchema = z.object({
  categoryId: uuidSchema,
  type: transactionTypeSchema,
  amountPaise: positivePaiseSchema,
  description: z
    .string()
    .trim()
    .min(1, "Description is required.")
    .max(200, "Description must be 200 characters or fewer."),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  frequency: recurrenceFrequencySchema,
  intervalCount: z
    .number()
    .int("Repeat interval must be a whole number.")
    .min(1, "Repeat interval must be at least 1.")
    .max(365, "Repeat interval must be 365 or less."),
  startDate: isoDateSchema,
  endDate: isoDateSchema.nullable().optional().transform((v) => v ?? null),
  nextRunDate: isoDateSchema,
  isActive: z.boolean(),
});

export const createRecurringRuleSchema = recurringRuleBaseSchema
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: "End date cannot be earlier than start date.",
    path: ["endDate"],
  })
  .refine((data) => data.nextRunDate >= data.startDate, {
    message: "Next due date cannot be earlier than start date.",
    path: ["nextRunDate"],
  });

export const updateRecurringRuleSchema = recurringRuleBaseSchema
  .extend({ id: uuidSchema })
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: "End date cannot be earlier than start date.",
    path: ["endDate"],
  })
  .refine((data) => data.nextRunDate >= data.startDate, {
    message: "Next due date cannot be earlier than start date.",
    path: ["nextRunDate"],
  });

export const updatePreferencesSchema = z.object({
  fullName: z
    .string()
    .trim()
    .max(120, "Full name must be 120 characters or fewer.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  monthStartDay: z
    .number()
    .int()
    .min(1, "Month start day must be between 1 and 28.")
    .max(28, "Month start day must be between 1 and 28."),
  openingBalancePaise: signedPaiseSchema,
});

export const exportTransactionsQuerySchema = z.object({
  monthKey: z.union([z.literal("all"), monthKeySchema]).default("all"),
  type: z.union([z.literal("all"), transactionTypeSchema]).default("all"),
  categoryId: z.union([z.literal("all"), uuidSchema]).default("all"),
  query: z.string().trim().max(120).optional(),
});
