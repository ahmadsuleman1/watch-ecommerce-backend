import { z } from "zod";

export const brandSchema = z.object({
  name: z.string().min(1).max(150),
  slug: z.string().min(1).max(150),
  logoUrl: z.string().url().optional().nullable(),
});

export const collectionSchema = z.object({
  brandId: z.number().int().positive(),
  name: z.string().min(1).max(150),
  slug: z.string().min(1).max(150),
  description: z.string().optional().nullable(),
});

export const productSchema = z.object({
  collectionId: z.number().int().positive(),
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200),
  movementType: z.enum(["automatic", "quartz", "mechanical", "solar"]).optional().nullable(),
  description: z.string().optional().nullable(),
});

export const variantSchema = z.object({
  productId: z.number().int().positive(),
  sku: z.string().min(1).max(100),
  referenceNumber: z.string().max(100).optional().nullable(),
  price: z.number().positive(),
  currency: z.string().max(10).optional(),
  stockQuantity: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  caseSize: z.string().max(20).optional().nullable(),
  caseMaterial: z.string().max(50).optional().nullable(),
  dialColor: z.string().max(50).optional().nullable(),
  imageUrls: z.array(z.string().url()).optional().default([]),
  primaryImageUrl: z.string().url().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const variantUpdateSchema = variantSchema.partial();

export const specificationSchema = z.object({
  variantId: z.number().int().positive(),
  movementSpecs: z.record(z.any()).optional().default({}),
  caseSpecs: z.record(z.any()).optional().default({}),
  strapSpecs: z.record(z.any()).optional().default({}),
  dialSpecs: z.record(z.any()).optional().default({}),
});

// Query params for GET /products - all optional, combinable (FR-01.5)
export const catalogFilterSchema = z.object({
  movement_type: z.string().optional(),
  dial_color: z.string().optional(),
  case_size: z.string().optional(),
  case_material: z.string().optional(),
  brand: z.string().optional(), // brand slug
  collection: z.string().optional(), // collection slug
  price_min: z.coerce.number().nonnegative().optional(),
  price_max: z.coerce.number().nonnegative().optional(),
  sort: z.enum(["price_asc", "price_desc", "newest"]).optional().default("newest"),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
