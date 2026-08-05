import { db } from "../db/index.js";
import { deliveryFeeRules } from "../db/schema/index.js";
import { asc } from "drizzle-orm";

export const calculateDeliveryFee = async (subtotal) => {
  const amount = Number(subtotal);

  const rules = await db
    .select()
    .from(deliveryFeeRules)
    .orderBy(asc(deliveryFeeRules.sortOrder));

  const matched = rules.find(
    (r) => amount >= Number(r.minAmount) && amount <= Number(r.maxAmount)
  );

  return matched ? Number(matched.fee) : 0;
};