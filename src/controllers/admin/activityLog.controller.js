import { desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import {
  activityLogs, coupons, brands, collections, products, productVariants,
} from "../../db/schema/index.js";
import { TRASH_WINDOW_HOURS } from "../../utils/activityLogger.js";

// Which entity types support one-click revert/restore, and their table + PK column.
const RESTORABLE = {
  coupon: { table: coupons, pk: coupons.id },
  brand: { table: brands, pk: brands.id },
  collection: { table: collections, pk: collections.id },
  product: { table: products, pk: products.id },
  variant: { table: productVariants, pk: productVariants.id },
};

// GET /admin/activity-log?page=&limit=&adminEmail=
export const getActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 30, adminEmail } = req.query;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    const condition = adminEmail ? eq(activityLogs.adminEmail, adminEmail) : undefined;

    const rows = await db
      .select()
      .from(activityLogs)
      .where(condition)
      .orderBy(desc(activityLogs.createdAt))
      .limit(limitNum)
      .offset(offset);

    // Mark delete-entries older than the trash window as permanently gone (informational only)
    const now = Date.now();
    const withTrashState = rows.map((r) => {
      if (r.action !== "delete") return r;
      const ageHours = (now - new Date(r.createdAt).getTime()) / 36e5;
      const canRestore = ageHours <= TRASH_WINDOW_HOURS && !r.isPermanentlyDeleted && r.entityType in RESTORABLE;
      return { ...r, canRestore, isPermanentlyDeleted: r.isPermanentlyDeleted || ageHours > TRASH_WINDOW_HOURS };
    });

    const [{ count }] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(activityLogs).where(condition);

    res.json({
      success: true,
      data: withTrashState,
      pagination: { page: pageNum, limit: limitNum, total: count, totalPages: Math.ceil(count / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /admin/activity-log/:id/revert
// For "update" actions: writes snapshotBefore back onto the row.
// For "delete" actions (within 24h): re-inserts the row from snapshotBefore.
export const revertActivity = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const log = await db.query.activityLogs.findFirst({ where: eq(activityLogs.id, id) });

    if (!log) return res.status(404).json({ success: false, message: "Activity entry not found" });
    if (log.isReverted) return res.status(400).json({ success: false, message: "Already reverted" });
    if (!log.snapshotBefore) return res.status(400).json({ success: false, message: "Nothing to revert" });

    const target = RESTORABLE[log.entityType];
    if (!target) {
      return res.status(400).json({ success: false, message: `Revert isn't supported for "${log.entityType}"` });
    }

    if (log.action === "delete") {
      const ageHours = (Date.now() - new Date(log.createdAt).getTime()) / 36e5;
      if (ageHours > TRASH_WINDOW_HOURS) {
        return res.status(410).json({ success: false, message: "Trash window (24h) has expired — this item was permanently deleted" });
      }
      await db.insert(target.table).values(log.snapshotBefore);
    } else if (log.action === "update") {
      await db.update(target.table).set(log.snapshotBefore).where(eq(target.pk, Number(log.entityId)));
    } else {
      return res.status(400).json({ success: false, message: "Only update/delete actions can be reverted" });
    }

    const [updatedLog] = await db
      .update(activityLogs)
      .set({ isReverted: true })
      .where(eq(activityLogs.id, id))
      .returning();

    res.json({ success: true, message: "Reverted", data: updatedLog });
  } catch (err) {
    next(err);
  }
};
