import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { adminUsers } from "../../db/schema/index.js";
import { comparePassword, hashPassword } from "../../utils/hash.js";
import { logActivity } from "../../utils/activityLogger.js";

// PUT /admin/account  { currentPassword, newEmail?, newPassword? }
export const updateAccount = async (req, res, next) => {
  try {
    const { currentPassword, newEmail, newPassword } = req.body;
    const adminId = req.admin.id;

    const admin = await db.query.adminUsers.findFirst({ where: eq(adminUsers.id, adminId) });
    if (!admin) return res.status(404).json({ success: false, message: "Admin not found" });

    const isMatch = await comparePassword(currentPassword, admin.passwordHash);
    if (!isMatch) return res.status(401).json({ success: false, message: "Current password is incorrect" });

    const updates = {};
    if (newEmail) updates.email = newEmail;
    if (newPassword) updates.passwordHash = await hashPassword(newPassword);

    const [updated] = await db.update(adminUsers).set(updates).where(eq(adminUsers.id, adminId)).returning();

    await logActivity({
      admin: req.admin,
      action: "update",
      entityType: "admin_account",
      entityId: adminId,
      description: `${admin.email} updated their login credentials`,
    });

    const { passwordHash, ...safe } = updated;
    res.json({ success: true, message: "Credentials updated", data: safe });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "That email is already in use" });
    }
    next(err);
  }
};
