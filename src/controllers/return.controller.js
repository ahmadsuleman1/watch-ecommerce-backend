import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { returns, orderItems, orders } from "../db/schema/index.js";

// POST /api/v1/returns - request a return on a delivered order item
export const createReturn = async (req, res, next) => {
  try {
    const { orderItemId, reason } = req.body;

    const orderItem = await db.query.orderItems.findFirst({
      where: eq(orderItems.id, orderItemId),
      with: { order: true },
    });
    if (!orderItem) return res.status(404).json({ success: false, message: "Order item not found" });
    if (orderItem.order.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Not your order" });
    }
    if (orderItem.order.status !== "delivered") {
      return res.status(400).json({ success: false, message: "Only delivered orders can be returned" });
    }

    const [returnRequest] = await db
      .insert(returns)
      .values({ orderId: orderItem.orderId, orderItemId, reason, status: "requested" })
      .returning();

    res.status(201).json({ success: true, data: returnRequest });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/returns - current user's return requests
export const getMyReturns = async (req, res, next) => {
  try {
    const list = await db.query.returns.findMany({
      with: { order: true, orderItem: { with: { variant: true } } },
      orderBy: (r, { desc }) => desc(r.requestedAt),
    });
    const mine = list.filter((r) => r.order.userId === req.user.id);
    res.json({ success: true, data: mine });
  } catch (err) {
    next(err);
  }
};
