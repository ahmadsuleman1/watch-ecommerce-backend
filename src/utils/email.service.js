import nodemailer from "nodemailer";
import { db } from "../db/index.js";
import { notificationLogs } from "../db/schema/index.js";

// Initialize transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.mailtrap.io",
  port: parseInt(process.env.SMTP_PORT || "2525"),
  auth: {
    user: process.env.SMTP_USER || "user",
    pass: process.env.SMTP_PASS || "pass",
  },
});

/**
 * Sends an email, retries once on failure, and logs to DB.
 */
export const sendEmail = async ({ to, subject, html, userId, type }) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || '"Watch Store" <noreply@watchstore.com>',
    to,
    subject,
    html,
  };

  let status = "failed";
  let maxRetries = 1;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await transporter.sendMail(mailOptions);
      status = "sent";
      break; // Success, exit loop
    } catch (error) {
      console.error(`[EmailService] Failed to send email to ${to} (Attempt ${attempt + 1}):`, error.message);
      if (attempt === maxRetries) {
        status = "failed";
      } else {
        // Wait briefly before retrying
        await new Promise((res) => setTimeout(res, 1000));
      }
    }
  }

  // Log in database
  try {
    await db.insert(notificationLogs).values({
      userId: userId || null,
      type,
      channel: "email",
      recipient: to,
      status,
    });
  } catch (dbError) {
    console.error("[EmailService] Failed to log notification in DB:", dbError.message);
  }

  return status === "sent";
};
