import { z } from "zod";

// ---------- Coupons ----------
export const couponSchema = z.object({
  code: z.string().min(2).max(50).transform((v) => v.toUpperCase().trim()),
  discountPercent: z.number().positive().max(100),
  usageLimit: z.number().int().positive().default(100),
  oneTimePerCustomer: z.boolean().optional().default(false),
  status: z.enum(["active", "inactive"]).optional().default("active"),
});

// ---------- Delivery Fee ----------
export const deliveryFeeRuleSchema = z.object({
  id: z.number().int().positive().optional(), // present when updating an existing row
  minAmount: z.number().min(0),
  maxAmount: z.number().min(0),
  fee: z.number().min(0),
});

export const deliveryFeeBulkSchema = z.object({
  rules: z.array(deliveryFeeRuleSchema).min(1),
});

// ---------- Site Settings (generic key/value) ----------
export const siteSettingSchema = z.object({
  value: z.record(z.any()).or(z.array(z.any())),
});

// ---------- Policies ----------
export const policySchema = z.object({
  content: z.string(),
});

// ---------- Account Settings ----------
export const accountUpdateSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newEmail: z.string().email().optional(),
    newPassword: z.string().min(6).optional(),
  })
  .refine((data) => data.newEmail || data.newPassword, {
    message: "Provide newEmail and/or newPassword",
  });

// ---------- Backup & Restore ----------
export const restoreBackupSchema = z.object({
  data: z.record(z.any()),
});
