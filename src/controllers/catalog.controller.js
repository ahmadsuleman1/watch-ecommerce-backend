import { and, eq, gte, lte, asc, desc, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { productVariants, products, collections, brands } from "../db/schema/index.js";

/**
 * GET /api/v1/products
 * Combinable filters: movement_type, dial_color, case_size, case_material, brand, collection, price_min, price_max
 * + pagination (page, limit) + sort (price_asc, price_desc, newest)
 */
export const listProducts = async (req, res, next) => {
  try {
    const {
      movement_type, dial_color, case_size, case_material, brand, collection,
      price_min, price_max, sort, page, limit,
    } = req.validatedQuery;

    const conditions = [eq(productVariants.isActive, true)];

    if (movement_type) conditions.push(eq(products.movementType, movement_type));
    if (dial_color) conditions.push(eq(productVariants.dialColor, dial_color));
    if (case_size) conditions.push(eq(productVariants.caseSize, case_size));
    if (case_material) conditions.push(eq(productVariants.caseMaterial, case_material));
    if (brand) conditions.push(eq(brands.slug, brand));
    if (collection) conditions.push(eq(collections.slug, collection));
    if (price_min !== undefined) conditions.push(gte(productVariants.price, String(price_min)));
    if (price_max !== undefined) conditions.push(lte(productVariants.price, String(price_max)));

    const sortMap = {
      price_asc: asc(productVariants.price),
      price_desc: desc(productVariants.price),
      newest: desc(productVariants.id),
    };

    const offset = (page - 1) * limit;

    const rows = await db
      .select({
        variantId: productVariants.id,
        sku: productVariants.sku,
        price: productVariants.price,
        stockQuantity: productVariants.stockQuantity,
        caseSize: productVariants.caseSize,
        caseMaterial: productVariants.caseMaterial,
        dialColor: productVariants.dialColor,
        primaryImageUrl: productVariants.primaryImageUrl,
        productName: products.name,
        productSlug: products.slug,
        movementType: products.movementType,
        collectionName: collections.name,
        brandName: brands.name,
        brandSlug: brands.slug,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .innerJoin(collections, eq(products.collectionId, collections.id))
      .innerJoin(brands, eq(collections.brandId, brands.id))
      .where(and(...conditions))
      .orderBy(sortMap[sort])
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .innerJoin(collections, eq(products.collectionId, collections.id))
      .innerJoin(brands, eq(collections.brandId, brands.id))
      .where(and(...conditions));

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/products/:slug - full product detail with variants + specs
export const getProductBySlug = async (req, res, next) => {
  try {
    const product = await db.query.products.findFirst({
      where: eq(products.slug, req.params.slug),
      with: {
        collection: { with: { brand: true } },
        variants: true,
      },
    });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};
