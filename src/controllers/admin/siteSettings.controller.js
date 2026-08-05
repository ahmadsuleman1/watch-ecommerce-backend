import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { siteSettings } from "../../db/schema/index.js";
import { logActivity } from "../../utils/activityLogger.js";

// GET /admin/settings -> { about: {...}, contact: {...}, social_links: {...}, section_visibility: {...}, receipt: {...} }
export const getAllSettings = async (req, res, next) => {
  try {
    const rows = await db.select().from(siteSettings);
    const asObject = rows.reduce((acc, row) => {
      acc[row.key] = row.value;
      return acc;
    }, {});
    res.json({ success: true, data: asObject });
  } catch (err) {
    next(err);
  }
};

// GET /admin/settings/:key
export const getSettingByKey = async (req, res, next) => {
  try {
    const row = await db.query.siteSettings.findFirst({ where: eq(siteSettings.key, req.params.key) });
    res.json({ success: true, data: row?.value ?? null });
  } catch (err) {
    next(err);
  }
};

// PUT /admin/settings/:key  { value: {...} }
export const upsertSetting = async (req, res, next) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    const [row] = await db
      .insert(siteSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value, updatedAt: new Date() },
      })
      .returning();

    await logActivity({
      admin: req.admin,
      action: "update",
      entityType: "site_settings",
      entityId: key,
      description: `Updated "${key}" settings`,
    });

    res.json({ success: true, data: row.value });
  } catch (err) {
    next(err);
  }
};
