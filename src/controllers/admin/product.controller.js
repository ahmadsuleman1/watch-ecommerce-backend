import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { products } from "../../db/schema/index.js";

export const createProduct = async (req, res, next) => {
  try {
    const [product] = await db.insert(products).values(req.body).returning();
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "Product slug already exists" });
    }
    if (err.code === "23503") {
      return res.status(400).json({ success: false, message: "Invalid collectionId" });
    }
    next(err);
  }
};

export const getAllProducts = async (req, res, next) => {
  try {
    const all = await db.query.products.findMany({
      with: { collection: { with: { brand: true } }, variants: true },
    });
    res.json({ success: true, data: all });
  } catch (err) {
    next(err);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const product = await db.query.products.findFirst({
      where: eq(products.id, Number(req.params.id)),
      with: { collection: { with: { brand: true } }, variants: true },
    });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const [updated] = await db
      .update(products)
      .set(req.body)
      .where(eq(products.id, Number(req.params.id)))
      .returning();
    if (!updated) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, Number(req.params.id)))
      .returning();
    if (!deleted) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, message: "Product deleted" });
  } catch (err) {
    next(err);
  }
};
