import { eq, and } from "drizzle-orm";
import { db } from "../db/index.js";
import { addresses } from "../db/schema/index.js";

export const getAddresses = async (req, res, next) => {
  try {
    const list = await db.query.addresses.findMany({ where: eq(addresses.userId, req.user.id) });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
};

export const createAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // If this is set as default (or it's the user's first address), unset other defaults
    if (req.body.isDefault) {
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    }

    const [address] = await db.insert(addresses).values({ ...req.body, userId }).returning();
    res.status(201).json({ success: true, data: address });
  } catch (err) {
    next(err);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    const addressId = Number(req.params.id);
    const userId = req.user.id;

    const existing = await db.query.addresses.findFirst({
      where: and(eq(addresses.id, addressId), eq(addresses.userId, userId)),
    });
    if (!existing) return res.status(404).json({ success: false, message: "Address not found" });

    if (req.body.isDefault) {
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    }

    const [updated] = await db
      .update(addresses)
      .set(req.body)
      .where(eq(addresses.id, addressId))
      .returning();

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    const addressId = Number(req.params.id);
    const userId = req.user.id;

    const [deleted] = await db
      .delete(addresses)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
      .returning();

    if (!deleted) return res.status(404).json({ success: false, message: "Address not found" });
    res.json({ success: true, message: "Address deleted" });
  } catch (err) {
    next(err);
  }
};
