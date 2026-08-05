import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  numeric,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- brands ----------
export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  slug: varchar("slug", { length: 150 }).notNull().unique(),
  logoUrl: text("logo_url"),
});

// ---------- collections ----------
export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id")
    .notNull()
    .references(() => brands.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 150 }).notNull(),
  slug: varchar("slug", { length: 150 }).notNull().unique(),
  description: text("description"),
});

// ---------- products ----------
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id")
    .notNull()
    .references(() => collections.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 200 }).notNull().unique(),
  movementType: varchar("movement_type", { length: 50 }), // e.g. automatic, quartz, mechanical
  description: text("description"), // marketing/story copy shown on the product page
});

// ---------- product_variants ----------
// NOTE: movement/case/strap/dial specs used to live in a separate
// "product_specifications" table. Since a variant always has exactly one
// spec row (1-to-1) and the data is small, it's merged in here directly —
// one less table, no join needed to read a variant's specs.
export const productVariants = pgTable("product_variants", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  sku: varchar("sku", { length: 100 }).notNull().unique(),
  referenceNumber: varchar("reference_number", { length: 100 }),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).notNull().default("PKR"), // single currency for now, kept for future extensibility
  stockQuantity: integer("stock_quantity").notNull().default(0),

  lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
  caseSize: varchar("case_size", { length: 20 }), // e.g. 41mm
  caseMaterial: varchar("case_material", { length: 50 }),
  dialColor: varchar("dial_color", { length: 50 }),
  imageUrls: jsonb("image_urls").notNull().default([]), // array of image URLs
  primaryImageUrl: text("primary_image_url"),
  isActive: boolean("is_active").notNull().default(true),

  // merged from product_specifications
  movementSpecs: jsonb("movement_specs").default({}),
  caseSpecs: jsonb("case_specs").default({}),
  strapSpecs: jsonb("strap_specs").default({}),
  dialSpecs: jsonb("dial_specs").default({}),
});

// ---------- relations ----------
export const brandsRelations = relations(brands, ({ many }) => ({
  collections: many(collections),
}));

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  brand: one(brands, { fields: [collections.brandId], references: [brands.id] }),
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  collection: one(collections, {
    fields: [products.collectionId],
    references: [collections.id],
  }),
  variants: many(productVariants),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
}));
