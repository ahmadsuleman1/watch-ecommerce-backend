import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { marketingPixels } from "../../db/schema/index.js";

export const createPixel = async (req, res, next) => {
  try {
    const [pixel] = await db.insert(marketingPixels).values(req.body).returning();
    res.status(201).json({ success: true, data: pixel });
  } catch (err) {
    next(err);
  }
};

export const getAllPixels = async (req, res, next) => {
  try {
    const all = await db.select().from(marketingPixels);
    res.json({ success: true, data: all });
  } catch (err) {
    next(err);
  }
};

export const updatePixel = async (req, res, next) => {
  try {
    const [updated] = await db
      .update(marketingPixels)
      .set(req.body)
      .where(eq(marketingPixels.id, Number(req.params.id)))
      .returning();
    if (!updated) return res.status(404).json({ success: false, message: "Pixel not found" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// FR-08.3: pixel enable/disable without removing stored config -
// same as updatePixel (isActive toggle), kept as a dedicated route for clarity
export const togglePixel = async (req, res, next) => {
  try {
    const pixel = await db.query.marketingPixels.findFirst({
      where: eq(marketingPixels.id, Number(req.params.id)),
    });
    if (!pixel) return res.status(404).json({ success: false, message: "Pixel not found" });

    const [updated] = await db
      .update(marketingPixels)
      .set({ isActive: !pixel.isActive })
      .where(eq(marketingPixels.id, pixel.id))
      .returning();

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deletePixel = async (req, res, next) => {
  try {
    const [deleted] = await db
      .delete(marketingPixels)
      .where(eq(marketingPixels.id, Number(req.params.id)))
      .returning();
    if (!deleted) return res.status(404).json({ success: false, message: "Pixel not found" });
    res.json({ success: true, message: "Pixel deleted" });
  } catch (err) {
    next(err);
  }
};
