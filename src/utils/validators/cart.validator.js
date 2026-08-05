import { z } from "zod";

export const addCartItemSchema = z.object({
  variantId: z.number().int().positive(),
  quantity: z.number().int().positive().default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().positive(),
});

export const addWishlistItemSchema = z.object({
  variantId: z.number().int().positive(),
});
