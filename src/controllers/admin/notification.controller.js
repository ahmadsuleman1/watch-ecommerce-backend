import { desc } from "drizzle-orm";
import { db } from "../../db/index.js";
import { notificationLogs } from "../../db/schema/index.js";

export const getAllNotifications = async (req, res, next) => {
  try {
    const list = await db
      .select()
      .from(notificationLogs)
      .orderBy(desc(notificationLogs.sentAt))
      .limit(100);
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
};
