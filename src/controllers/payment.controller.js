import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { payments, orders, notificationLogs } from "../db/schema/index.js";
import { initiateGatewayPayment } from "../utils/paymentGateway.js";
import { sendEmail } from "../utils/email.service.js";
import { sendSMS } from "../utils/sms.service.js";

// POST /api/v1/payments/:paymentId/initiate
export const initiatePayment = async (req, res, next) => {
  try {
    const paymentId = Number(req.params.paymentId);

    const payment = await db.query.payments.findFirst({
      where: eq(payments.id, paymentId),
      with: { order: true },
    });
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });
    if (payment.order.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Not your order" });
    }

    const gatewayResponse = await initiateGatewayPayment({
      payment,
      order: payment.order,
      method: payment.paymentMethod,
    });

    await db
      .update(payments)
      .set({ transactionId: gatewayResponse.gatewayTransactionId })
      .where(eq(payments.id, paymentId));

    res.json({ success: true, data: { redirectUrl: gatewayResponse.redirectUrl } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/payments/webhook
// Called by the payment gateway once the customer completes/fails payment.
// NOTE: in production, verify the gateway's signature/secret before trusting this payload.
export const handlePaymentWebhook = async (req, res, next) => {
  try {
    const { transactionId, status } = req.body; // status: "success" | "failed"

    const payment = await db.query.payments.findFirst({
      where: eq(payments.transactionId, transactionId),
    });
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });

    const newPaymentStatus = status === "success" ? "success" : "failed";

    await db
      .update(payments)
      .set({ status: newPaymentStatus, paidAt: status === "success" ? new Date() : null })
      .where(eq(payments.id, payment.id));

    if (status === "success") {
      const [order] = await db
        .update(orders)
        .set({ status: "paid" })
        .where(eq(orders.id, payment.orderId))
        .returning();

      // FR-11.1: order-confirmation notification immediately after successful checkout
      const user = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, order.userId) });
      
      if (user) {
        await sendEmail({
          to: user.email,
          subject: "Order Confirmation - Watch Store",
          html: `<h1>Thank you for your order!</h1><p>Your order #${order.orderNumber} has been confirmed.</p>`,
          userId: user.id,
          type: "order_confirmation",
        });

        if (order.shippingPhone || user.phone) {
          await sendSMS({
            to: order.shippingPhone || user.phone,
            message: `Your Watch Store order #${order.orderNumber} has been confirmed. Thank you!`,
            userId: user.id,
            type: "order_confirmation",
          });
        }
      }
    }

    res.json({ success: true, message: "Webhook processed" });
  } catch (err) {
    next(err);
  }
};
