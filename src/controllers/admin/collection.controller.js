import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { collections } from "../../db/schema/index.js";

export const createCollection = async (req, res, next) => {
  try {
    const [collection] = await db.insert(collections).values(req.body).returning();
    res.status(201).json({ success: true, data: collection });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "Collection slug already exists" });
    }
    if (err.code === "23503") {
      return res.status(400).json({ success: false, message: "Invalid brandId" });
    }
    next(err);
  }
};

export const getAllCollections = async (req, res, next) => {
  try {
    const all = await db.query.collections.findMany({ with: { brand: true } });
    res.json({ success: true, data: all });
  } catch (err) {
    next(err);
  }
};

export const getCollectionById = async (req, res, next) => {
  try {
    const collection = await db.query.collections.findFirst({
      where: eq(collections.id, Number(req.params.id)),
      with: { brand: true },
    });
    if (!collection) return res.status(404).json({ success: false, message: "Collection not found" });
    res.json({ success: true, data: collection });
  } catch (err) {
    next(err);
  }
};

export const updateCollection = async (req, res, next) => {
  try {
    const [updated] = await db
      .update(collections)
      .set(req.body)
      .where(eq(collections.id, Number(req.params.id)))
      .returning();
    if (!updated) return res.status(404).json({ success: false, message: "Collection not found" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteCollection = async (req, res, next) => {
  try {
    const [deleted] = await db
      .delete(collections)
      .where(eq(collections.id, Number(req.params.id)))
      .returning();
    if (!deleted) return res.status(404).json({ success: false, message: "Collection not found" });
    res.json({ success: true, message: "Collection deleted" });
  } catch (err) {
    next(err);
  }
};
