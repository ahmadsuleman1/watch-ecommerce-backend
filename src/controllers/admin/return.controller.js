import { eq, sql, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import { returns, orders, orderItems, productVariants, inventoryUnits } from "../../db/schema/index.js";

export const getAllReturns = async (req, res, next) => {
  try {
    const list = await db.query.returns.findMany({
      with: { order: true, orderItem: { with: { variant: true } } },
      orderBy: (r, { desc }) => desc(r.requestedAt),
    });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/admin/orders/returns/:id/approve
export const approveReturn = async (req, res, next) => {
  try {
    const returnId = Number(req.params.id);
    const returnReq = await db.query.returns.findFirst({ where: eq(returns.id, returnId) });
    if (!returnReq) return res.status(404).json({ success: false, message: "Return request not found" });

    const [updated] = await db
      .update(returns)
      .set({ status: "approved" })
      .where(eq(returns.id, returnId))
      .returning();

    await db.update(orders).set({ status: "return_requested" }).where(eq(orders.id, returnReq.orderId));

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/admin/orders/returns/:id/reject
export const rejectReturn = async (req, res, next) => {
  try {
    const returnId = Number(req.params.id);
    const [updated] = await db
      .update(returns)
      .set({ status: "rejected" })
      .where(eq(returns.id, returnId))
      .returning();
    if (!updated) return res.status(404).json({ success: false, message: "Return request not found" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/admin/orders/returns/:id/mark-returned
// Item physically received back - restore stock + inventory unit status (FR-10.3)
export const markReturned = async (req, res, next) => {
  try {
    const returnId = Number(req.params.id);

    const returnReq = await db.query.returns.findFirst({
      where: eq(returns.id, returnId),
      with: { orderItem: true },
    });
    if (!returnReq) return res.status(404).json({ success: false, message: "Return request not found" });
    if (returnReq.status !== "approved") {
      return res.status(400).json({ success: false, message: "Return must be approved first" });
    }

    await db.transaction(async (tx) => {
      const { orderItem } = returnReq;

      await tx
        .update(productVariants)
        .set({ stockQuantity: sql`${productVariants.stockQuantity} + ${orderItem.quantity}` })
        .where(eq(productVariants.id, orderItem.variantId));

      // Restore the specific serial-numbered units tied to this order item
      await tx
        .update(inventoryUnits)
        .set({ status: "returned" })
        .where(eq(inventoryUnits.orderItemId, orderItem.id));

      await tx.update(orders).set({ status: "returned" }).where(eq(orders.id, returnReq.orderId));
    });

    res.json({ success: true, message: "Item marked as returned, stock restored" });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/admin/orders/returns/:id/refund
export const processRefund = async (req, res, next) => {
  try {
    const returnId = Number(req.params.id);
    const { refundAmount } = req.body;

    const returnReq = await db.query.returns.findFirst({ where: eq(returns.id, returnId) });
    if (!returnReq) return res.status(404).json({ success: false, message: "Return request not found" });

    const [updated] = await db
      .update(returns)
      .set({ status: "refunded", refundAmount: refundAmount.toFixed(2), processedAt: new Date() })
      .where(eq(returns.id, returnId))
      .returning();

    await db.update(orders).set({ status: "refunded" }).where(eq(orders.id, returnReq.orderId));

    // Actual refund-to-payment-method call would go through the same gateway
    // adapter used for payment (src/utils/paymentGateway.js) once real
    // JazzCash/Easypaisa credentials are wired in.
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};
