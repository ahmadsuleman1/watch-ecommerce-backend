import { eq, and } from "drizzle-orm";
import { db } from "../db/index.js";
import { cart, cartItems, productVariants } from "../db/schema/index.js";
import { calculateDeliveryFee } from "../utils/deliveryFee.js";
// Every user has exactly one cart row (created at registration).
const getOrCreateCart = async (userId) => {
  let userCart = await db.query.cart.findFirst({ where: eq(cart.userId, userId) });
  if (!userCart) {
    [userCart] = await db.insert(cart).values({ userId }).returning();
  }
  return userCart;
};

export const getCart = async (req, res, next) => {
  try {
    const userCart = await getOrCreateCart(req.user.id);
    const items = await db.query.cartItems.findMany({
      where: eq(cartItems.cartId, userCart.id),
      with: { variant: true },
    });

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.variant.price) * item.quantity,
      0
    );

    const deliveryFee = await calculateDeliveryFee(subtotal);
    const grandTotal = subtotal + deliveryFee;

    res.json({
      success: true,
      data: {
        cartId: userCart.id,
        items,
        summary: {
          subtotal: Number(subtotal.toFixed(2)),
          deliveryFee: Number(deliveryFee.toFixed(2)),
          grandTotal: Number(grandTotal.toFixed(2)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};
export const addCartItem = async (req, res, next) => {
  try {
    const { variantId, quantity } = req.body;
    const userCart = await getOrCreateCart(req.user.id);

    const variant = await db.query.productVariants.findFirst({ where: eq(productVariants.id, variantId) });
    if (!variant || !variant.isActive) {
      return res.status(404).json({ success: false, message: "Variant not found" });
    }

    const existingItem = await db.query.cartItems.findFirst({
      where: and(eq(cartItems.cartId, userCart.id), eq(cartItems.variantId, variantId)),
    });

    const requestedQty = existingItem ? existingItem.quantity + quantity : quantity;

    // FR-02.2: validate requested quantity against stock before allowing checkout/add
    if (requestedQty > variant.stockQuantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${variant.stockQuantity} unit(s) in stock`,
      });
    }

    let item;
    if (existingItem) {
      [item] = await db
        .update(cartItems)
        .set({ quantity: requestedQty })
        .where(eq(cartItems.id, existingItem.id))
        .returning();
    } else {
      [item] = await db.insert(cartItems).values({ cartId: userCart.id, variantId, quantity }).returning();
    }

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const itemId = Number(req.params.itemId);

    const item = await db.query.cartItems.findFirst({
      where: eq(cartItems.id, itemId),
      with: { variant: true, cart: true },
    });
    if (!item || item.cart.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    if (quantity > item.variant.stockQuantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${item.variant.stockQuantity} unit(s) in stock`,
      });
    }

    const [updated] = await db
      .update(cartItems)
      .set({ quantity })
      .where(eq(cartItems.id, itemId))
      .returning();

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const removeCartItem = async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);

    const item = await db.query.cartItems.findFirst({
      where: eq(cartItems.id, itemId),
      with: { cart: true },
    });
    if (!item || item.cart.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    await db.delete(cartItems).where(eq(cartItems.id, itemId));
    res.json({ success: true, message: "Item removed from cart" });
  } catch (err) {
    next(err);
  }
};
