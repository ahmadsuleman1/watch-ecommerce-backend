import { asc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { deliveryFeeRules } from "../../db/schema/index.js";
import { logActivity } from "../../utils/activityLogger.js";

export const getDeliveryFeeRules = async (req, res, next) => {
  try {
    const rules = await db.select().from(deliveryFeeRules).orderBy(asc(deliveryFeeRules.sortOrder));
    res.json({ success: true, data: rules });
  } catch (err) {
    next(err);
  }
};

// Mirrors the "Add Rule" / "Save Rules" UI: replaces the whole rule set in one go.
export const saveDeliveryFeeRules = async (req, res, next) => {
  try {
    const { rules } = req.body;

    await db.transaction(async (tx) => {
      await tx.delete(deliveryFeeRules);
      if (rules.length) {
        await tx.insert(deliveryFeeRules).values(
          rules.map((r, idx) => ({
            minAmount: r.minAmount,
            maxAmount: r.maxAmount,
            fee: r.fee,
            sortOrder: idx,
          }))
        );
      }
    });

    await logActivity({
      admin: req.admin,
      action: "update",
      entityType: "delivery_fee_rules",
      entityId: null,
      description: `Saved ${rules.length} delivery fee rule(s)`,
    });

    const saved = await db.select().from(deliveryFeeRules).orderBy(asc(deliveryFeeRules.sortOrder));
    res.json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
};

export const deleteDeliveryFeeRule = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [deleted] = await db.delete(deliveryFeeRules).where(eq(deliveryFeeRules.id, id)).returning();
    if (!deleted) return res.status(404).json({ success: false, message: "Rule not found" });
    res.json({ success: true, message: "Rule deleted" });
  } catch (err) {
    next(err);
  }
};
