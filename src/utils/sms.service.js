import { db } from "../db/index.js";
import { notificationLogs } from "../db/schema/index.js";

/**
 * Sends an SMS, retries once on failure, and logs to DB.
 */
export const sendSMS = async ({ to, message, userId, type }) => {
  let status = "failed";
  let maxRetries = 1;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Mock SMS Gateway integration (e.g., Twilio or local Pakistani gateway)
      console.log(`[SMSService] Sending SMS to ${to}: "${message}"`);
      
      // Simulate network request
      await new Promise((res) => setTimeout(res, 500));
      
      // Simulate success
      status = "sent";
      break; 
    } catch (error) {
      console.error(`[SMSService] Failed to send SMS to ${to} (Attempt ${attempt + 1}):`, error.message);
      if (attempt === maxRetries) {
        status = "failed";
      } else {
        await new Promise((res) => setTimeout(res, 1000));
      }
    }
  }

  // Log in database
  try {
    await db.insert(notificationLogs).values({
      userId: userId || null,
      type,
      channel: "sms",
      recipient: to,
      status,
    });
  } catch (dbError) {
    console.error("[SMSService] Failed to log notification in DB:", dbError.message);
  }

  return status === "sent";
};
