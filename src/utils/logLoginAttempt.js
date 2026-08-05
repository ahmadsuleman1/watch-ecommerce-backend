import { db } from "../db/index.js";
import { loginAttempts } from "../db/schema/index.js";

/**
 * Logs every login attempt (success/failed) with IP + device info.
 * userId is nullable - failed attempts against an unknown email still get logged
 * so repeated fake-signup / brute-force patterns from one IP can be detected (FR-06.2).
 */
export const logLoginAttempt = async ({ userId = null, ipAddress, deviceInfo, status }) => {
  try {
    await db.insert(loginAttempts).values({
      userId,
      ipAddress,
      deviceInfo,
      status, // "success" | "failed"
    });
  } catch (err) {
    // Never let logging failure break the auth flow
    console.error("Failed to log login attempt:", err.message);
  }
};

/** Extracts client IP, respecting reverse-proxy headers (nginx/PM2). */
export const getClientIp = (req) => {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.socket.remoteAddress;
};
