import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { adminUsers, adminLoginActivity } from "../db/schema/index.js";
import { comparePassword } from "../utils/hash.js";
import { signAdminToken, verifyAdminToken } from "../utils/jwt.js";
import { logLoginAttempt, getClientIp } from "../utils/logLoginAttempt.js";
import { parseUserAgent } from "../utils/deviceParser.js";

export const adminLogin = async (req, res, next) => {
  const { email, password } = req.body;
  const ipAddress = getClientIp(req);
  const userAgent = req.headers["user-agent"] || "unknown";
  const { os, browser, device } = parseUserAgent(userAgent);

  try {
    const admin = await db.query.adminUsers.findFirst({ where: eq(adminUsers.email, email) });

    if (!admin) {
      await logLoginAttempt({ ipAddress, deviceInfo: userAgent, status: "failed" });
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await comparePassword(password, admin.passwordHash);

    if (!isMatch) {
      await logLoginAttempt({ ipAddress, deviceInfo: userAgent, status: "failed" });
      await db.insert(adminLoginActivity).values({
        adminId: admin.id,
        adminEmail: admin.email,
        sessionId: crypto.randomUUID(),
        ipAddress, userAgent, device, browser, os,
        status: "failed",
      });
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    await logLoginAttempt({ ipAddress, deviceInfo: userAgent, status: "success" });

    // One row per session — sessionId travels inside the JWT so /admin/logout
    // can find and close out exactly this row (not some other open session).
    const sessionId = crypto.randomUUID();
    await db.insert(adminLoginActivity).values({
      adminId: admin.id,
      adminEmail: admin.email,
      sessionId,
      ipAddress, userAgent, device, browser, os,
      status: "success",
    });

    const token = signAdminToken({ id: admin.id, email: admin.email, role: admin.role, sessionId });

    res.status(200).json({
      success: true,
      message: "Admin login successful",
      data: {
        admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
        token,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/admin/logout — stamps logoutAt on this session's activity row
export const adminLogout = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(" ")[1];
    if (!token) return res.status(200).json({ success: true, message: "Logged out" });

    let sessionId;
    try {
      sessionId = verifyAdminToken(token).sessionId;
    } catch {
      return res.status(200).json({ success: true, message: "Logged out" });
    }

    if (sessionId) {
      await db.update(adminLoginActivity)
        .set({ logoutAt: new Date() })
        .where(eq(adminLoginActivity.sessionId, sessionId));
    }

    res.json({ success: true, message: "Logged out" });
  } catch (err) {
    next(err);
  }
};
