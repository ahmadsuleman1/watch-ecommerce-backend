import {
  pgTable,
  serial,
  varchar,
  integer,
  numeric,
  text,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { orders, orderItems } from "./commerce.js";
import { users } from "./users.js";
import { productVariants } from "./catalog.js";

export const returnStatusEnum = pgEnum("return_status", [
  "requested",
  "approved",
  "rejected",
  "refunded",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "order_confirmation",
  "shipping_update",
  "password_reset",
  "low_stock_alert",
]);

export const notificationChannelEnum = pgEnum("notification_channel", ["email", "sms"]);
export const notificationStatusEnum = pgEnum("notification_status", ["sent", "failed"]);

export const inventoryStatusEnum = pgEnum("inventory_status", [
  "in_stock",
  "reserved",
  "sold",
  "returned",
]);

// ---------- returns ----------
export const returns = pgTable("returns", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id),
  orderItemId: integer("order_item_id")
    .notNull()
    .references(() => orderItems.id),
  reason: text("reason").notNull(),
  status: returnStatusEnum("status").notNull().default("requested"),
  refundAmount: numeric("refund_amount", { precision: 12, scale: 2 }),
  requestedAt: timestamp("requested_at").notNull().defaultNow(),
  processedAt: timestamp("processed_at"),
});

// ---------- notification_logs ----------
export const notificationLogs = pgTable("notification_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id), // nullable
  type: notificationTypeEnum("type").notNull(),
  channel: notificationChannelEnum("channel").notNull(),
  recipient: varchar("recipient", { length: 255 }).notNull(),
  status: notificationStatusEnum("status").notNull(),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
});

// ---------- inventory_units ----------
export const inventoryUnits = pgTable("inventory_units", {
  id: serial("id").primaryKey(),
  variantId: integer("variant_id")
    .notNull()
    .references(() => productVariants.id),
  serialNumber: varchar("serial_number", { length: 100 }).notNull().unique(),
  status: inventoryStatusEnum("status").notNull().default("in_stock"),
  orderItemId: integer("order_item_id").references(() => orderItems.id), // nullable
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- relations ----------
export const returnsRelations = relations(returns, ({ one }) => ({
  order: one(orders, { fields: [returns.orderId], references: [orders.id] }),
  orderItem: one(orderItems, { fields: [returns.orderItemId], references: [orderItems.id] }),
}));

export const inventoryUnitsRelations = relations(inventoryUnits, ({ one }) => ({
  variant: one(productVariants, {
    fields: [inventoryUnits.variantId],
    references: [productVariants.id],
  }),
  orderItem: one(orderItems, {
    fields: [inventoryUnits.orderItemId],
    references: [orderItems.id],
  }),
}));
