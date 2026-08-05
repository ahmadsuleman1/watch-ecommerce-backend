import { sql, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { productVariants, products, adminUsers } from "../../db/schema/index.js";
import { sendEmail } from "../../utils/email.service.js";

// Job: Alert admins if any product variant stock is at or below its lowStockThreshold
export const runLowStockAlerts = async () => {
  try {
    // Find all variants where stock is dangerously low
    const lowStockItems = await db
      .select({
        variantId: productVariants.id,
        sku: productVariants.sku,
        stockQuantity: productVariants.stockQuantity,
        lowStockThreshold: productVariants.lowStockThreshold,
        productName: products.name,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(sql`${productVariants.stockQuantity} <= ${productVariants.lowStockThreshold} AND ${productVariants.isActive} = true`);

    if (lowStockItems.length === 0) {
      console.log("[Cron] Low Stock Alerts: No variants below threshold.");
      return;
    }

    // Get all admin emails
    const admins = await db.select({ email: adminUsers.email }).from(adminUsers);
    
    if (admins.length === 0) {
      console.log("[Cron] Low Stock Alerts: No admins found to notify.");
      return;
    }

    // Format email content
    let htmlContent = `<h2>Low Stock Alert</h2><p>The following variants are running low on stock:</p><ul>`;
    for (const item of lowStockItems) {
      htmlContent += `<li><strong>${item.productName} (SKU: ${item.sku})</strong> - Stock: ${item.stockQuantity} (Threshold: ${item.lowStockThreshold})</li>`;
    }
    htmlContent += `</ul>`;

    // Send email to all admins
    console.log(`[Cron] Low Stock Alerts: Sending alerts to ${admins.length} admins for ${lowStockItems.length} items.`);
    
    for (const admin of admins) {
      await sendEmail({
        to: admin.email,
        subject: "Low Stock Alert - Watch Store Admin",
        html: htmlContent,
        userId: null, // Null because admins are not in the 'users' table
        type: "low_stock_alert",
      });
    }

  } catch (error) {
    console.error("[Cron] Failed to run low stock alerts:", error);
  }
};
