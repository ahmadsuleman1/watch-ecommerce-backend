import {
  pgTable,
  serial,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { adminUsers } from "./platform.js";

export const couponStatusEnum = pgEnum("coupon_status", ["active", "inactive"]);
export const activityActionEnum = pgEnum("activity_action", [
  "create",
  "update",
  "delete",
]);

// ---------- coupons ----------
export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  discountPercent: numeric("discount_percent", { precision: 5, scale: 2 }).notNull(),
  usageLimit: integer("usage_limit").notNull().default(100),
  usedCount: integer("used_count").notNull().default(0),
  oneTimePerCustomer: boolean("one_time_per_customer").notNull().default(false),
  status: couponStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- delivery_fee_rules ----------
// Tiered delivery fee e.g. 0-9000 => 350, 9100-9999 => 400 ...
export const deliveryFeeRules = pgTable("delivery_fee_rules", {
  id: serial("id").primaryKey(),
  minAmount: numeric("min_amount", { precision: 12, scale: 2 }).notNull(),
  maxAmount: numeric("max_amount", { precision: 12, scale: 2 }).notNull(),
  fee: numeric("fee", { precision: 12, scale: 2 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

// ---------- site_settings ----------
// Generic key/value store. One row per logical settings block, e.g.
// key = "about"            -> { content }
// key = "contact"          -> { email, phone, address, copyrightNotice }
// key = "social_links"     -> { instagram, facebook, tiktok }
// key = "section_visibility" -> { aboutSection, contactSection }
// key = "receipt"          -> { companyLogoUrl, companyName, companyAddress, contactInfo, footerText }
// key = "policy_shipping" / "policy_faq" / "policy_terms" / "policy_privacy" -> { content }
//   (policies used to live in their own table — merged in here since it's
//   the exact same key/value shape, just one less table to maintain)
export const siteSettings = pgTable("site_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---------- activity_logs (Activity & Trash) ----------
// Every create/update/delete an admin makes gets logged here.
// snapshotBefore stores the row's previous state so an edit can be reverted
// or a delete can be restored (within the 24h trash window).
export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => adminUsers.id),
  adminEmail: varchar("admin_email", { length: 255 }).notNull(),
  action: activityActionEnum("action").notNull(),
  entityType: varchar("entity_type", { length: 100 }).notNull(), // e.g. "product", "coupon"
  entityId: varchar("entity_id", { length: 100 }),
  description: varchar("description", { length: 500 }).notNull(),
  snapshotBefore: jsonb("snapshot_before"),
  isReverted: boolean("is_reverted").notNull().default(false),
  isPermanentlyDeleted: boolean("is_permanently_deleted").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
