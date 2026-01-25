import { db } from "./db";
import { users, userRoles } from "@shared/schema";
import { eq } from "drizzle-orm";

const ADMIN_USERS = [
  {
    id: "39727967",
    email: "thomasbro@gmail.com",
    firstName: "Tom",
    lastName: "Brown",
    role: "app_admin" as const,
  },
];

export async function seedAdminUsers() {
  console.log("[SEED] Checking admin users...");
  
  for (const adminUser of ADMIN_USERS) {
    try {
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, adminUser.id));

      if (!existingUser) {
        await db.insert(users).values({
          id: adminUser.id,
          email: adminUser.email,
          firstName: adminUser.firstName,
          lastName: adminUser.lastName,
        });
        console.log(`[SEED] Created user: ${adminUser.email}`);
      }

      const [existingRole] = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, adminUser.id));

      if (!existingRole) {
        await db.insert(userRoles).values({
          userId: adminUser.id,
          role: adminUser.role,
        });
        console.log(`[SEED] Assigned ${adminUser.role} role to: ${adminUser.email}`);
      } else if (existingRole.role !== adminUser.role) {
        await db
          .update(userRoles)
          .set({ role: adminUser.role })
          .where(eq(userRoles.userId, adminUser.id));
        console.log(`[SEED] Updated role to ${adminUser.role} for: ${adminUser.email}`);
      } else {
        console.log(`[SEED] Admin user already configured: ${adminUser.email} (${existingRole.role})`);
      }
    } catch (error) {
      console.error(`[SEED] Error seeding admin user ${adminUser.email}:`, error);
    }
  }
  
  console.log("[SEED] Admin users check complete");
}
