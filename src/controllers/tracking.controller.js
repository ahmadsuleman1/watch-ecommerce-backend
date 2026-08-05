import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { marketingPixels } from "../db/schema/index.js";

// GET /api/v1/tracking/pixels - storefront calls this to init TikTok/GA scripts
export const getActivePixels = async (req, res, next) => {
  try {
    const active = await db.select().from(marketingPixels).where(eq(marketingPixels.isActive, true));
    res.json({ success: true, data: active });
  } catch (err) {
    next(err);
  }
};
