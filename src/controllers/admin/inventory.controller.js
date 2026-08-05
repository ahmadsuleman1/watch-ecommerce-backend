import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { inventoryUnits } from "../../db/schema/index.js";

// Receive new physical stock - one row per serial number (FR-13.1)
export const receiveInventoryUnits = async (req, res, next) => {
  try {
    const { variantId, serialNumbers } = req.body; // serialNumbers: string[]

    if (!Array.isArray(serialNumbers) || serialNumbers.length === 0) {
      return res.status(400).json({ success: false, message: "serialNumbers array is required" });
    }

    const rows = serialNumbers.map((serialNumber) => ({ variantId, serialNumber, status: "in_stock" }));
    const created = await db.insert(inventoryUnits).values(rows).returning();

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, message: "One or more serial numbers already exist" });
    }
    if (err.code === "23503") {
      return res.status(400).json({ success: false, message: "Invalid variantId" });
    }
    next(err);
  }
};

// FR-13.3: look up a unit by serial number - status + associated order
export const getUnitBySerialNumber = async (req, res, next) => {
  try {
    const unit = await db.query.inventoryUnits.findFirst({
      where: eq(inventoryUnits.serialNumber, req.params.serialNumber),
      with: {
        variant: true,
        orderItem: { with: { order: true } },
      },
    });
    if (!unit) return res.status(404).json({ success: false, message: "Serial number not found" });
    res.json({ success: true, data: unit });
  } catch (err) {
    next(err);
  }
};

export const getUnitsByVariant = async (req, res, next) => {
  try {
    const units = await db.query.inventoryUnits.findMany({
      where: eq(inventoryUnits.variantId, Number(req.params.variantId)),
    });
    res.json({ success: true, data: units });
  } catch (err) {
    next(err);
  }
};
