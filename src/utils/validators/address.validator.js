import { z } from "zod";

export const addressSchema = z.object({
  label: z.string().max(50).optional(),
  street: z.string().min(1).max(255),
  city: z.string().min(1).max(100),
  country: z.string().min(1).max(100),
  postalCode: z.string().max(20).optional(),
  isDefault: z.boolean().optional().default(false),
});

export const addressUpdateSchema = addressSchema.partial();
