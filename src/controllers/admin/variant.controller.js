import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { productVariants } from "../../db/schema/index.js";

export const createVariant = async (req, res, next) => {
  try {
    const [variant] = await db
      .insert(productVariants)
      .values({ ...req.body, price: String(req.body.price) }) // numeric columns expect string in drizzle-pg
      .returning();
    res.status(201).json({ success: true, data: variant });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "SKU already exists" });
    }
    if (err.code === "23503") {
      return res.status(400).json({ success: false, message: "Invalid productId" });
    }
    next(err);
  }
};

export const getAllVariants = async (req, res, next) => {
  try {
    const all = await db.query.productVariants.findMany({ with: { product: true } });
    res.json({ success: true, data: all });
  } catch (err) {
    next(err);
  }
};

export const getVariantById = async (req, res, next) => {
  try {
    const variant = await db.query.productVariants.findFirst({
      where: eq(productVariants.id, Number(req.params.id)),
      with: { product: true },
    });
    if (!variant) return res.status(404).json({ success: false, message: "Variant not found" });
    res.json({ success: true, data: variant });
  } catch (err) {
    next(err);
  }
};

export const updateVariant = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (payload.price !== undefined) payload.price = String(payload.price);

    const [updated] = await db
      .update(productVariants)
      .set(payload)
      .where(eq(productVariants.id, Number(req.params.id)))
      .returning();
    if (!updated) return res.status(404).json({ success: false, message: "Variant not found" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteVariant = async (req, res, next) => {
  try {
    const [deleted] = await db
      .delete(productVariants)
      .where(eq(productVariants.id, Number(req.params.id)))
      .returning();
    if (!deleted) return res.status(404).json({ success: false, message: "Variant not found" });
    res.json({ success: true, message: "Variant deleted" });
  } catch (err) {
    next(err);
  }
};
