import { eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { cart, cartItems } from "../../db/schema/index.js";

// Job: Clean up abandoned carts older than retentionDays
export const runCartCleanup = async (retentionDays) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    // Drizzle doesn't have a direct delete with join for carts, but carts have cascade delete
    // So deleting the cart will delete cart_items.
    const deletedCarts = await db
      .delete(cart)
      .where(sql`${cart.createdAt} < ${cutoffDate}`)
      .returning({ id: cart.id });

    console.log(`[Cron] Cart cleanup deleted ${deletedCarts.length} abandoned carts older than ${retentionDays} days.`);
  } catch (error) {
    console.error("[Cron] Failed to run cart cleanup:", error);
  }
};
