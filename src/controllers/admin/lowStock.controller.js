import { sql, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { productVariants, products } from "../../db/schema/index.js";

export const getLowStockVariants = async (req, res, next) => {
  try {
    const rows = await db
      .select({
        id: productVariants.id,
        sku: productVariants.sku,
        stockQuantity: productVariants.stockQuantity,
        lowStockThreshold: productVariants.lowStockThreshold,
        price: productVariants.price,
        dialColor: productVariants.dialColor,
        caseSize: productVariants.caseSize,
        primaryImageUrl: productVariants.primaryImageUrl,
        productName: products.name,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        sql`${productVariants.stockQuantity} <= ${productVariants.lowStockThreshold} AND ${productVariants.isActive} = true`
      );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};
