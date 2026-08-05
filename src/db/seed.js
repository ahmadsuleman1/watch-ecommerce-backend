import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index.js";
import { adminUsers } from "./schema/index.js";
import { hashPassword } from "../utils/hash.js";

/**
 * Seeds (or resets) a default super_admin so the admin panel can log in.
 * Email:    admin@watchstore.com
 * Password: Admin@12345
 *
 * Run: npm run db:seed
 * Re-running updates the password if the admin already exists (upsert).
 */
async function seed() {
  const email = process.env.SEED_ADMIN_EMAIL || "admin@watchstore.com";
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
  const name = process.env.SEED_ADMIN_NAME || "Super Admin";

  const passwordHash = await hashPassword(password);

  const existing = await db.query.adminUsers.findFirst({
    where: eq(adminUsers.email, email),
  });

  if (existing) {
    await db
      .update(adminUsers)
      .set({ passwordHash, name, role: "super_admin" })
      .where(eq(adminUsers.id, existing.id));

    console.log("Admin already existed — password & name reset:");
    console.log(`  Id:       ${existing.id}`);
    console.log(`  Email:    ${email}`);
    console.log(`  Password: ${password}`);
    console.log(`  Role:     super_admin`);
    process.exit(0);
  }

  const [created] = await db
    .insert(adminUsers)
    .values({
      name,
      email,
      passwordHash,
      role: "super_admin",
    })
    .returning();

  console.log("Default admin created:");
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log(`  Role:     ${created.role}`);
  console.log(`  Id:       ${created.id}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
