import { db } from "../../db/index.js";
import { siteSettings } from "../../db/schema/index.js";
import { logActivity } from "../../utils/activityLogger.js";

const VALID_TYPES = ["shipping", "faq", "terms", "privacy"];
const keyFor = (type) => `policy_${type}`;

// GET /admin/policies -> { shipping: "...", faq: "...", terms: "...", privacy: "..." }
export const getAllPolicies = async (req, res, next) => {
  try {
    const rows = await db.select().from(siteSettings);
    const asObject = VALID_TYPES.reduce((acc, type) => {
      const row = rows.find((r) => r.key === keyFor(type));
      acc[type] = row?.value?.content ?? "";
      return acc;
    }, {});
    res.json({ success: true, data: asObject });
  } catch (err) {
    next(err);
  }
};

// PUT /admin/policies/:type  { content: "..." }
export const upsertPolicy = async (req, res, next) => {
  try {
    const { type } = req.params;
    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ success: false, message: `type must be one of ${VALID_TYPES.join(", ")}` });
    }
    const { content } = req.body;
    const key = keyFor(type);

    const [row] = await db
      .insert(siteSettings)
      .values({ key, value: { content }, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: { content }, updatedAt: new Date() },
      })
      .returning();

    await logActivity({
      admin: req.admin,
      action: "update",
      entityType: "policy",
      entityId: type,
      description: `Updated ${type} policy`,
    });

    res.json({ success: true, data: { type, content: row.value.content } });
  } catch (err) {
    next(err);
  }
};
