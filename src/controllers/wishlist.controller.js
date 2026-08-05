import { eq, and } from "drizzle-orm";
import { db } from "../db/index.js";
import { wishlist, wishlistItems } from "../db/schema/index.js";

const getOrCreateWishlist = async (userId) => {
  let userWishlist = await db.query.wishlist.findFirst({ where: eq(wishlist.userId, userId) });
  if (!userWishlist) {
    [userWishlist] = await db.insert(wishlist).values({ userId }).returning();
  }
  return userWishlist;
};

export const getWishlist = async (req, res, next) => {
  try {
    const userWishlist = await getOrCreateWishlist(req.user.id);
    const items = await db.query.wishlistItems.findMany({
      where: eq(wishlistItems.wishlistId, userWishlist.id),
      with: { variant: true },
    });
    res.json({ success: true, data: { wishlistId: userWishlist.id, items } });
  } catch (err) {
    next(err);
  }
};

export const addWishlistItem = async (req, res, next) => {
  try {
    const { variantId } = req.body;
    const userWishlist = await getOrCreateWishlist(req.user.id);

    const existing = await db.query.wishlistItems.findFirst({
      where: and(eq(wishlistItems.wishlistId, userWishlist.id), eq(wishlistItems.variantId, variantId)),
    });
    if (existing) {
      return res.status(409).json({ success: false, message: "Already in wishlist" });
    }

    const [item] = await db
      .insert(wishlistItems)
      .values({ wishlistId: userWishlist.id, variantId })
      .returning();

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    if (err.code === "23503") {
      return res.status(400).json({ success: false, message: "Invalid variantId" });
    }
    next(err);
  }
};

export const removeWishlistItem = async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);

    const item = await db.query.wishlistItems.findFirst({
      where: eq(wishlistItems.id, itemId),
      with: { wishlist: true },
    });
    if (!item || item.wishlist.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: "Wishlist item not found" });
    }

    await db.delete(wishlistItems).where(eq(wishlistItems.id, itemId));
    res.json({ success: true, message: "Item removed from wishlist" });
  } catch (err) {
    next(err);
  }
};
