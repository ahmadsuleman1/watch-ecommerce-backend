import { desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { adminLoginActivity } from "../../db/schema/index.js";

// GET /admin/login-activity?page=&limit=&adminEmail=
export const getAdminLoginActivity = async (req, res, next) => {
  try {
    const { page = 1, limit = 30, adminEmail } = req.query;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    const condition = adminEmail ? eq(adminLoginActivity.adminEmail, adminEmail) : undefined;

    const rows = await db
      .select()
      .from(adminLoginActivity)
      .where(condition)
      .orderBy(desc(adminLoginActivity.loginAt))
      .limit(limitNum)
      .offset(offset);

    const [{ count }] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(adminLoginActivity)
      .where(condition);

    res.json({
      success: true,
      data: rows,
      pagination: { page: pageNum, limit: limitNum, total: count, totalPages: Math.ceil(count / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};
