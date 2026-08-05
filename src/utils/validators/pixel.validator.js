import { z } from "zod";

export const pixelSchema = z.object({
  platform: z.enum(["tiktok", "google_analytics"]),
  pixelId: z.string().min(1).max(150),
  isActive: z.boolean().optional().default(true),
});

export const pixelUpdateSchema = pixelSchema.partial();
