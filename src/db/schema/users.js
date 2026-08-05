import {
  pgTable,
  serial,
  varchar,
  boolean,
  integer,
  date,
  timestamp,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- users ----------
// NOTE: newsletter/marketing/cookies preferences used to live in a separate
// "user_preferences" table. Since it's always a 1-to-1 row per user with
// just 3 booleans, it's merged in here directly — one less table.
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 30 }),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  dateOfBirth: date("date_of_birth"),
  country: varchar("country", { length: 100 }),
  passwordResetToken: varchar("password_reset_token", { length: 255 }),
  passwordResetExpires: timestamp("password_reset_expires"),
  createdAt: timestamp("created_at").notNull().defaultNow(),

  // merged from user_preferences
  newsletterOptedIn: boolean("newsletter_opted_in").notNull().default(false),
  marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
  cookiesAccepted: boolean("cookies_accepted").notNull().default(false),
});

// ---------- addresses ----------
export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 50 }), // e.g. Home, Office
  street: varchar("street", { length: 255 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  country: varchar("country", { length: 100 }).notNull(),
  postalCode: varchar("postal_code", { length: 20 }),
  isDefault: boolean("is_default").notNull().default(false),
});

// ---------- relations ----------
export const usersRelations = relations(users, ({ many }) => ({
  addresses: many(addresses),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, { fields: [addresses.userId], references: [users.id] }),
}));
