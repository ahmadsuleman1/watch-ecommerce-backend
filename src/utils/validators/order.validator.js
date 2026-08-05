import { z } from "zod";

export const checkoutSchema = z.object({
  addressId: z.number().int().positive(),
  paymentMethod: z.enum(["jazzcash", "easypaisa", "COD"]),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending", "paid", "shipped", "delivered", "cancelled",
    "return_requested", "returned", "refunded",
  ]),
});
