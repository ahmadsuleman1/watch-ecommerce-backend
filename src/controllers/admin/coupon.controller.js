import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { coupons } from "../../db/schema/index.js";
import { logActivity } from "../../utils/activityLogger.js";

export const getAllCoupons = async (req, res, next) => {
  try {
    const all = await db.select().from(coupons).orderBy(coupons.id);
    res.json({ success: true, data: all });
  } catch (err) {
    next(err);
  }
};

export const createCoupon = async (req, res, next) => {
  try {
    const [coupon] = await db.insert(coupons).values(req.body).returning();
    await logActivity({
      admin: req.admin,
      action: "create",
      entityType: "coupon",
      entityId: coupon.id,
      description: `Created coupon ${coupon.code}`,
    });
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "Coupon code already exists" });
    }
    next(err);
  }
};

export const updateCoupon = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.query.coupons.findFirst({ where: eq(coupons.id, id) });
    if (!existing) return res.status(404).json({ success: false, message: "Coupon not found" });

    const [updated] = await db.update(coupons).set(req.body).where(eq(coupons.id, id)).returning();

    await logActivity({
      admin: req.admin,
      action: "update",
      entityType: "coupon",
      entityId: id,
      description: `Edited coupon ${existing.code}`,
      snapshotBefore: existing,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteCoupon = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [deleted] = await db.delete(coupons).where(eq(coupons.id, id)).returning();
    if (!deleted) return res.status(404).json({ success: false, message: "Coupon not found" });

    await logActivity({
      admin: req.admin,
      action: "delete",
      entityType: "coupon",
      entityId: id,
      description: `Deleted coupon ${deleted.code}`,
      snapshotBefore: deleted,
    });

    res.json({ success: true, message: "Coupon deleted" });
  } catch (err) {
    next(err);
  }
};
