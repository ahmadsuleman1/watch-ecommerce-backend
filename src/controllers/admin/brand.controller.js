import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { brands } from "../../db/schema/index.js";

export const createBrand = async (req, res, next) => {
  try {
    const [brand] = await db.insert(brands).values(req.body).returning();
    res.status(201).json({ success: true, data: brand });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "Brand slug already exists" });
    }
    next(err);
  }
};

export const getAllBrands = async (req, res, next) => {
  try {
    const allBrands = await db.select().from(brands);
    res.json({ success: true, data: allBrands });
  } catch (err) {
    next(err);
  }
};

export const getBrandById = async (req, res, next) => {
  try {
    const brand = await db.query.brands.findFirst({ where: eq(brands.id, Number(req.params.id)) });
    if (!brand) return res.status(404).json({ success: false, message: "Brand not found" });
    res.json({ success: true, data: brand });
  } catch (err) {
    next(err);
  }
};

export const updateBrand = async (req, res, next) => {
  try {
    const [updated] = await db
      .update(brands)
      .set(req.body)
      .where(eq(brands.id, Number(req.params.id)))
      .returning();
    if (!updated) return res.status(404).json({ success: false, message: "Brand not found" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteBrand = async (req, res, next) => {
  try {
    const [deleted] = await db
      .delete(brands)
      .where(eq(brands.id, Number(req.params.id)))
      .returning();
    if (!deleted) return res.status(404).json({ success: false, message: "Brand not found" });
    res.json({ success: true, message: "Brand deleted" });
  } catch (err) {
    next(err);
  }
};
