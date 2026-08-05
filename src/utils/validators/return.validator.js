import { z } from "zod";

export const createReturnSchema = z.object({
  orderItemId: z.number().int().positive(),
  reason: z.string().min(1).max(1000),
});

export const refundSchema = z.object({
  refundAmount: z.number().positive(),
});
