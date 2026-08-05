import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { productVariants } from "../../db/schema/index.js";

// Movement/case/strap/dial specs now live directly on product_variants
// (merged from the old separate product_specifications table — it was
// always a 1-to-1 relationship, so this avoids an unnecessary join).

// Upsert: writes the 4 spec fields onto the variant row
export const upsertSpecification = async (req, res, next) => {
  try {
    const { variantId, movementSpecs, caseSpecs, strapSpecs, dialSpecs } = req.body;

    const [updated] = await db
      .update(productVariants)
      .set({ movementSpecs, caseSpecs, strapSpecs, dialSpecs })
      .where(eq(productVariants.id, variantId))
      .returning();

    if (!updated) return res.status(404).json({ success: false, message: "Variant not found" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const getSpecificationByVariant = async (req, res, next) => {
  try {
    const variant = await db.query.productVariants.findFirst({
      where: eq(productVariants.id, Number(req.params.variantId)),
      columns: {
        id: true, sku: true, movementSpecs: true, caseSpecs: true, strapSpecs: true, dialSpecs: true,
      },
    });
    if (!variant) return res.status(404).json({ success: false, message: "Variant not found" });
    res.json({ success: true, data: variant });
  } catch (err) {
    next(err);
  }
};
