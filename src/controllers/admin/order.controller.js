import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { orders, notificationLogs } from "../../db/schema/index.js";
import { sendEmail } from "../../utils/email.service.js";
import { sendSMS } from "../../utils/sms.service.js";

export const getAllOrders = async (req, res, next) => {
  try {
    const list = await db.query.orders.findMany({
      with: { items: { with: { variant: true } }, payments: true, user: true },
      orderBy: (o, { desc }) => desc(o.createdAt),
    });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const order = await db.query.orders.findFirst({
      where: eq(orders.id, Number(req.params.id)),
      with: { items: { with: { variant: true } }, payments: true, user: true },
    });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// FR-11.2: shipping-update notification whenever status changes to shipped/delivered
export const updateOrderStatus = async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;

    const [updated] = await db.update(orders).set({ status }).where(eq(orders.id, orderId)).returning();
    if (!updated) return res.status(404).json({ success: false, message: "Order not found" });

    if (status === "shipped" || status === "delivered") {
      const user = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, updated.userId) });
      
      if (user) {
        await sendEmail({
          to: user.email,
          subject: `Order ${status.charAt(0).toUpperCase() + status.slice(1)} - Watch Store`,
          html: `<h1>Order Update</h1><p>Your order #${updated.orderNumber} has been ${status}.</p>`,
          userId: user.id,
          type: "shipping_update",
        });

        if (updated.shippingPhone || user.phone) {
          await sendSMS({
            to: updated.shippingPhone || user.phone,
            message: `Your Watch Store order #${updated.orderNumber} is now ${status}.`,
            userId: user.id,
            type: "shipping_update",
          });
        }
      }
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};
