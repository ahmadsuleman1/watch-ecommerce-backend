import { eq, and, sql, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  cart,
  cartItems,
  productVariants,
  orders,
  orderItems,
  addresses,
  users,
  inventoryUnits,
} from "../db/schema/index.js";
import { generateOrderNumber } from "../utils/orderNumber.js";
import { calculateDeliveryFee } from "../utils/deliveryFee.js";

// POST /api/v1/orders/checkout
export const checkout = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { addressId } = req.body;

    const userCart = await db.query.cart.findFirst({
      where: eq(cart.userId, userId),
    });

    if (!userCart) {
      return res.status(400).json({
        success: false,
        message: "Cart not found",
      });
    }

    const items = await db.query.cartItems.findMany({
      where: eq(cartItems.cartId, userCart.id),
      with: {
        variant: true,
      },
    });

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    const address = await db.query.addresses.findFirst({
      where: and(
        eq(addresses.id, addressId),
        eq(addresses.userId, userId)
      ),
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });

    // Check stock
    for (const item of items) {
      if (!item.variant.isActive) {
        return res.status(400).json({
          success: false,
          message: `${item.variant.sku} is no longer available`,
        });
      }

      if (item.quantity > item.variant.stockQuantity) {
        return res.status(400).json({
          success: false,
          message: `Only ${item.variant.stockQuantity} unit(s) of ${item.variant.sku} in stock`,
        });
      }
    }

    // Calculate totals
    const subtotal = items.reduce(
      (sum, item) =>
        sum + Number(item.variant.price) * item.quantity,
      0
    );

    const deliveryFee = await calculateDeliveryFee(subtotal);
    const totalAmount = subtotal + deliveryFee;

    const result = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          userId,
          orderNumber: generateOrderNumber(),
          status: "pending",
          totalAmount: totalAmount.toFixed(2),

          shippingAddressId: address.id,
          shippingFullName: `${user.firstName} ${user.lastName}`,
          shippingPhone: user.phone || "",
          shippingStreet: address.street,
          shippingCity: address.city,
          shippingCountry: address.country,
          shippingPostalCode: address.postalCode,
        })
        .returning();

      for (const item of items) {
        const unitPrice = Number(item.variant.price);
        const itemSubtotal = unitPrice * item.quantity;

        const [orderItem] = await tx
          .insert(orderItems)
          .values({
            orderId: order.id,
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: unitPrice.toFixed(2),
            subtotal: itemSubtotal.toFixed(2),
          })
          .returning();

        const decremented = await tx
          .update(productVariants)
          .set({
            stockQuantity: sql`${productVariants.stockQuantity} - ${item.quantity}`,
          })
          .where(
            and(
              eq(productVariants.id, item.variantId),
              sql`${productVariants.stockQuantity} >= ${item.quantity}`
            )
          )
          .returning();

        if (decremented.length === 0) {
          throw Object.assign(
            new Error(
              `Stock changed for ${item.variant.sku}, please retry`
            ),
            {
              statusCode: 409,
            }
          );
        }

        const availableUnits = await tx
          .select({
            id: inventoryUnits.id,
          })
          .from(inventoryUnits)
          .where(
            and(
              eq(inventoryUnits.variantId, item.variantId),
              eq(inventoryUnits.status, "in_stock")
            )
          )
          .limit(item.quantity);

        if (availableUnits.length > 0) {
          await tx
            .update(inventoryUnits)
            .set({
              status: "sold",
              orderItemId: orderItem.id,
            })
            .where(
              inArray(
                inventoryUnits.id,
                availableUnits.map((u) => u.id)
              )
            );
        }
      }

      // Clear cart
      await tx
        .delete(cartItems)
        .where(eq(cartItems.cartId, userCart.id));

      return {
        order,
        subtotal,
        deliveryFee,
        totalAmount,
      };
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: {
        order: result.order,
        summary: {
          subtotal: Number(result.subtotal.toFixed(2)),
          deliveryFee: Number(result.deliveryFee.toFixed(2)),
          grandTotal: Number(result.totalAmount.toFixed(2)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/orders
export const getMyOrders = async (req, res, next) => {
  try {
    const list = await db.query.orders.findMany({
      where: eq(orders.userId, req.user.id),
      with: {
        items: {
          with: {
            variant: true,
          },
        },
      },
      orderBy: (o, { desc }) => desc(o.createdAt),
    });

    res.json({
      success: true,
      data: list,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/orders/:id
export const getMyOrderById = async (req, res, next) => {
  try {
    const order = await db.query.orders.findFirst({
      where: and(
        eq(orders.id, Number(req.params.id)),
        eq(orders.userId, req.user.id)
      ),
      with: {
        items: {
          with: {
            variant: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (err) {
    next(err);
  }
};