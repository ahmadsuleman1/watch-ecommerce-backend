import {
  pgTable,
  serial,
  varchar,
  boolean,
  integer,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const loginStatusEnum = pgEnum("login_status", ["success", "failed"]);
export const adminRoleEnum = pgEnum("admin_role", ["super_admin", "manager"]);
// "meta" (Facebook/Meta Pixel) removed per product decision.
export const pixelPlatformEnum = pgEnum("pixel_platform", [
  "tiktok",
  "google_analytics",
]);

// ---------- cron_jobs ----------
export const cronJobs = pgTable("cron_jobs", {
  id: serial("id").primaryKey(),
  jobName: varchar("job_name", { length: 150 }).notNull(),
  targetTable: varchar("target_table", { length: 100 }).notNull(),
  retentionDays: integer("retention_days").notNull().default(30),
  lastRunAt: timestamp("last_run_at"),
  isActive: boolean("is_active").notNull().default(true),
});

// ---------- login_attempts ----------
export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id), // nullable - unknown email attempts too
  ipAddress: varchar("ip_address", { length: 45 }).notNull(), // supports IPv6
  deviceInfo: varchar("device_info", { length: 255 }),
  status: loginStatusEnum("status").notNull(),
  attemptedAt: timestamp("attempted_at").notNull().defaultNow(),
});

// ---------- marketing_pixels ----------
export const marketingPixels = pgTable("marketing_pixels", {
  id: serial("id").primaryKey(),
  platform: pixelPlatformEnum("platform").notNull(),
  pixelId: varchar("pixel_id", { length: 150 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

// ---------- admin_users ----------
export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: adminRoleEnum("role").notNull().default("manager"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- admin_login_activity ----------
// Every admin-panel login session: who, when, from where, what device/browser,
// and when they logged out. Distinct from "login_attempts" above (customer-facing)
// and from the CRUD "activity_logs" table (tracks edits, not sessions).
export const adminLoginActivity = pgTable("admin_login_activity", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => adminUsers.id),
  adminEmail: varchar("admin_email", { length: 255 }).notNull(),
  sessionId: varchar("session_id", { length: 100 }).notNull().unique(),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: varchar("user_agent", { length: 500 }),
  device: varchar("device", { length: 100 }),
  browser: varchar("browser", { length: 100 }),
  os: varchar("os", { length: 100 }),
  status: loginStatusEnum("status").notNull(),
  loginAt: timestamp("login_at").notNull().defaultNow(),
  logoutAt: timestamp("logout_at"),
});
