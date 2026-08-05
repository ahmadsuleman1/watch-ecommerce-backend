import { db } from "../db/index.js";
import { activityLogs } from "../db/schema/index.js";

/**
 * Records an admin action so it shows up in Activity & Trash.
 * For "update"/"delete" actions, pass the row's PREVIOUS state as
 * `snapshotBefore` so it can later be reverted / restored.
 *
 * @param {{ admin: {id:number,email:string}, action: "create"|"update"|"delete",
 *   entityType: string, entityId: string|number, description: string, snapshotBefore?: object }} params
 */
export const logActivity = async ({
  admin,
  action,
  entityType,
  entityId,
  description,
  snapshotBefore = null,
}) => {
  try {
    await db.insert(activityLogs).values({
      adminId: admin?.id ?? null,
      adminEmail: admin?.email ?? "unknown",
      action,
      entityType,
      entityId: entityId != null ? String(entityId) : null,
      description,
      snapshotBefore,
    });
  } catch (err) {
    // Logging must never break the primary request
    // eslint-disable-next-line no-console
    console.error("activityLogger failed:", err.message);
  }
};

// Trash entries older than this are treated as permanently gone (FR: 24h window)
export const TRASH_WINDOW_HOURS = 24;
