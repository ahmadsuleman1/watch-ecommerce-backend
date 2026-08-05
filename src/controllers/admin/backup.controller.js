import { db } from "../../db/index.js";
import {
  brands, collections, products, productVariants,
  coupons, deliveryFeeRules, siteSettings,
} from "../../db/schema/index.js";

// Tables included in backup/restore, in FK-safe (parent-first) order.
// NOTE: users/orders/payments are intentionally excluded from restore for safety —
// wiping real customer/order data from a JSON upload is too dangerous to automate.
const TABLE_MAP = {
  brands,
  collections,
  products,
  productVariants,
  coupons,
  deliveryFeeRules,
  siteSettings,
};
const RESTORE_ORDER = [
  "brands", "collections", "products", "productVariants",
  "coupons", "deliveryFeeRules", "siteSettings",
];

// GET /admin/backup -> downloadable JSON snapshot
export const exportBackup = async (req, res, next) => {
  try {
    const data = {};
    for (const [name, table] of Object.entries(TABLE_MAP)) {
      data[name] = await db.select().from(table);
    }

    const filename = `zingzest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Type", "application/json");
    res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      note: "Catalog + settings only. Users, orders and payments are not included in this backup.",
      data,
    });
  } catch (err) {
    next(err);
  }
};

// POST /admin/backup/restore  { data: { brands: [...], products: [...], ... } }
// Overwrites the catalog/settings tables listed above with the uploaded JSON.
export const restoreBackup = async (req, res, next) => {
  try {
    const { data } = req.body;

    await db.transaction(async (tx) => {
      // delete children first, then parents, to respect FKs
      for (const name of [...RESTORE_ORDER].reverse()) {
        await tx.delete(TABLE_MAP[name]);
      }
      // insert parents first, then children
      for (const name of RESTORE_ORDER) {
        const rows = data[name];
        if (Array.isArray(rows) && rows.length) {
          await tx.insert(TABLE_MAP[name]).values(rows);
        }
      }
    });

    res.json({ success: true, message: "Restore complete (catalog & settings tables only)" });
  } catch (err) {
    next(err);
  }
};
