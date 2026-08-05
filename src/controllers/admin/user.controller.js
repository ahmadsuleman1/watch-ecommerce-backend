import { eq, or, ilike, desc, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users, loginAttempts } from "../../db/schema/index.js";

// GET /api/v1/admin/users
export const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    let condition = undefined;
    if (search) {
      condition = or(
        ilike(users.email, `%${search}%`),
        ilike(users.firstName, `%${search}%`),
        ilike(users.lastName, `%${search}%`)
      );
    }

    const rows = await db.select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      phone: users.phone,
      country: users.country,
      createdAt: users.createdAt,
    })
      .from(users)
      .where(condition)
      .limit(limitNum)
      .offset(offset)
      .orderBy(desc(users.createdAt));

    const [{ count }] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(users)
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

// GET /api/v1/admin/users/:id
export const getUserById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const user = await db.query.users.findFirst({
      where: eq(users.id, id),
      with: {
        addresses: true,
        
      }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    
    // Do not return password hash
    const { passwordHash, ...safeUser } = user;
    res.json({ success: true, data: safeUser });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/admin/users/login-attempts/all
export const getLoginAttempts = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, ipAddress, status, userId, startDate, endDate } = req.query;
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    if (ipAddress) conditions.push(ilike(loginAttempts.ipAddress, `%${ipAddress}%`));
    if (status) conditions.push(eq(loginAttempts.status, status));
    if (userId) conditions.push(eq(loginAttempts.userId, Number(userId)));
    if (startDate) conditions.push(sql`${loginAttempts.attemptedAt} >= ${new Date(startDate).toISOString()}`);
    if (endDate) conditions.push(sql`${loginAttempts.attemptedAt} <= ${new Date(endDate).toISOString()}`);

    const whereClause = conditions.length > 0 ? sql`${conditions.reduce((a, b) => sql`${a} AND ${b}`)}` : undefined;

    const rows = await db
      .select()
      .from(loginAttempts)
      .where(whereClause)
      .limit(limitNum)
      .offset(offset)
      .orderBy(desc(loginAttempts.attemptedAt));

    const [{ count }] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(loginAttempts)
      .where(whereClause);

    res.json({
      success: true,
      data: rows,
      pagination: { page: pageNum, limit: limitNum, total: count, totalPages: Math.ceil(count / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};
