import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users, cart, wishlist } from "../db/schema/index.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { signCustomerToken } from "../utils/jwt.js";
import { logLoginAttempt, getClientIp } from "../utils/logLoginAttempt.js";
import { sendEmail } from "../utils/email.service.js";

export const register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, phone, password, dateOfBirth, country,
      newsletterOptedIn, marketingOptIn, cookiesAccepted } = req.body;

    const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (existing) {comparePassword
      return res.status(409).json({ success: false, message: "Email already registered" });
    }

    const passwordHash = await hashPassword(password);

    const [newUser] = await db
      .insert(users)
      .values({
        firstName, lastName, email, phone, passwordHash, dateOfBirth, country,
        newsletterOptedIn, marketingOptIn, cookiesAccepted,
      })
      .returning();

    await db.insert(cart).values({ userId: newUser.id });
    await db.insert(wishlist).values({ userId: newUser.id });

    const token = signCustomerToken({ id: newUser.id, email: newUser.email });

    res.status(201).json({
      success: true,
      message: "Registered successfully",
      data: {
        user: { id: newUser.id, firstName, lastName, email },
        token,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  const { email, password } = req.body;
  const ipAddress = getClientIp(req);
  const deviceInfo = req.headers["user-agent"] || "unknown";

  try {
    const user = await db.query.users.findFirst({ where: eq(users.email, email) });

    if (!user) {
      await logLoginAttempt({ ipAddress, deviceInfo, status: "failed" });
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await comparePassword(password, user.passwordHash);

    if (!isMatch) {
      await logLoginAttempt({ userId: user.id, ipAddress, deviceInfo, status: "failed" });
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    await logLoginAttempt({ userId: user.id, ipAddress, deviceInfo, status: "success" });

    const token = signCustomerToken({ id: user.id, email: user.email });

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: { id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email },
        token,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMyProfile = async (req, res, next) => {
  try {
    const me = await db.query.users.findFirst({ where: eq(users.id, req.user.id) });
    if (!me) return res.status(404).json({ success: false, message: "User not found" });
    const { passwordHash, passwordResetToken, passwordResetExpires, ...safe } = me;
    res.json({ success: true, data: safe });
  } catch (err) {
    next(err);
  }
};

export const updateMyProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, phone, dateOfBirth, country,
      newsletterOptedIn, marketingOptIn, cookiesAccepted } = req.body;

    const updates = {};
    if (firstName !== undefined) updates.firstName = firstName;
    if (lastName !== undefined) updates.lastName = lastName;
    if (phone !== undefined) updates.phone = phone;
    if (dateOfBirth !== undefined) updates.dateOfBirth = dateOfBirth;
    if (country !== undefined) updates.country = country;
    if (newsletterOptedIn !== undefined) updates.newsletterOptedIn = newsletterOptedIn;
    if (marketingOptIn !== undefined) updates.marketingOptIn = marketingOptIn;
    if (cookiesAccepted !== undefined) updates.cookiesAccepted = cookiesAccepted;

    const [updated] = await db.update(users).set(updates).where(eq(users.id, req.user.id)).returning();
    const { passwordHash, passwordResetToken, passwordResetExpires, ...safe } = updated;
    res.json({ success: true, message: "Profile updated", data: safe });
  } catch (err) {
    next(err);
  }
};

export const updateMyEmail = async (req, res, next) => {
  try {
    const { currentPassword, newEmail } = req.body;
    const me = await db.query.users.findFirst({ where: eq(users.id, req.user.id) });
    if (!me) return res.status(404).json({ success: false, message: "User not found" });

    const isMatch = await comparePassword(currentPassword, me.passwordHash);
    if (!isMatch) return res.status(401).json({ success: false, message: "Current password is incorrect" });

    const [updated] = await db.update(users).set({ email: newEmail }).where(eq(users.id, req.user.id)).returning();
    res.json({ success: true, message: "Email updated", data: { email: updated.email } });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "That email is already in use" });
    }
    next(err);
  }
};

export const updateMyPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const me = await db.query.users.findFirst({ where: eq(users.id, req.user.id) });
    if (!me) return res.status(404).json({ success: false, message: "User not found" });

    const isMatch = await comparePassword(currentPassword, me.passwordHash);
    if (!isMatch) return res.status(401).json({ success: false, message: "Current password is incorrect" });

    const passwordHash = await hashPassword(newPassword);
    await db.update(users).set({ passwordHash }).where(eq(users.id, req.user.id));
    res.json({ success: true, message: "Password updated" });
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    res.json({ success: true, message: "If that email exists, a password reset link has been sent." });

    const user = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (!user) return;

    const resetToken = crypto.randomBytes(32).toString("hex");
    console.log("🔑 RESET TOKEN (dev only):", resetToken);

    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await db
      .update(users)
      .set({ passwordResetToken: hashedToken, passwordResetExpires: expiresAt })
      .where(eq(users.id, user.id));

    const resetUrl = `http://localhost:3000/reset-password?token=${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: "Password Reset Request - Watch Store",
      html: `<h2>Password Reset Request</h2>
             <p>You requested a password reset. Click the link below to set a new password:</p>
             <a href="${resetUrl}">${resetUrl}</a>
             <p>If you didn't request this, please ignore this email. This link will expire in 30 minutes.</p>`,
      userId: user.id,
      type: "password_reset",
    });

  } catch (err) {
    console.error("[Auth] Forgot password error:", err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await db.query.users.findFirst({
      where: eq(users.passwordResetToken, hashedToken)
    });

    if (!user || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
      return res.status(400).json({ success: false, message: "Token is invalid or has expired" });
    }

    const passwordHash = await hashPassword(newPassword);

    await db
      .update(users)
      .set({
        passwordHash,
        passwordResetToken: null,
        passwordResetExpires: null
      })
      .where(eq(users.id, user.id));

    res.json({ success: true, message: "Password has been successfully reset" });
  } catch (err) {
    next(err);
  }
};