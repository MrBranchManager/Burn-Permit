import { db } from "./db";
import { users, userRoles, burnZones } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

interface SeedUser {
  id?: string;
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  role: "public" | "burn_admin" | "app_admin";
  jurisdictionCounty?: string;
}

const ADMIN_USERS: SeedUser[] = [
  {
    id: "39727967",
    email: "thomasbro@gmail.com",
    firstName: "Tom",
    lastName: "Brown",
    role: "app_admin",
  },
  {
    email: "appadmin@demo.com",
    password: "AppAdmin123!",
    firstName: "Mike",
    lastName: "SystemAdmin",
    role: "app_admin",
  },
  {
    email: "burnadmin@demo.com",
    password: "BurnAdmin123!",
    firstName: "Sarah",
    lastName: "FireMarshal",
    role: "burn_admin",
    jurisdictionCounty: "Ada",
  },
  {
    email: "public@demo.com",
    password: "PublicUser123!",
    firstName: "John",
    lastName: "Citizen",
    role: "public",
  },
];

export async function seedAdminUsers() {
  console.log("[SEED] Checking admin users...");
  
  for (const adminUser of ADMIN_USERS) {
    try {
      // Look up by id if provided, otherwise by email
      let existingUser;
      if (adminUser.id) {
        [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, adminUser.id));
      } else {
        [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, adminUser.email));
      }

      let userId: string;

      if (!existingUser) {
        const insertValues: any = {
          email: adminUser.email,
          firstName: adminUser.firstName,
          lastName: adminUser.lastName,
          emailVerified: true,
        };
        
        if (adminUser.id) {
          insertValues.id = adminUser.id;
        }
        
        if (adminUser.password) {
          insertValues.passwordHash = await bcrypt.hash(adminUser.password, SALT_ROUNDS);
        }
        
        const [newUser] = await db.insert(users).values(insertValues).returning();
        userId = newUser.id;
        console.log(`[SEED] Created user: ${adminUser.email}`);
      } else {
        userId = existingUser.id;
        console.log(`[SEED] User already exists: ${adminUser.email}`);
      }

      // Get jurisdiction if needed
      let jurisdictionId: string | undefined;
      if (adminUser.jurisdictionCounty) {
        const [zone] = await db
          .select()
          .from(burnZones)
          .where(eq(burnZones.county, adminUser.jurisdictionCounty))
          .limit(1);
        if (zone) {
          jurisdictionId = zone.id;
        }
      }

      const [existingRole] = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));

      if (!existingRole) {
        await db.insert(userRoles).values({
          userId,
          role: adminUser.role,
          jurisdictionId,
        });
        console.log(`[SEED] Assigned ${adminUser.role} role to: ${adminUser.email}`);
      } else if (existingRole.role !== adminUser.role) {
        await db
          .update(userRoles)
          .set({ role: adminUser.role, jurisdictionId })
          .where(eq(userRoles.userId, userId));
        console.log(`[SEED] Updated role to ${adminUser.role} for: ${adminUser.email}`);
      } else {
        console.log(`[SEED] Role already configured: ${adminUser.email} (${existingRole.role})`);
      }
    } catch (error) {
      console.error(`[SEED] Error seeding admin user ${adminUser.email}:`, error);
    }
  }
  
  console.log("[SEED] Admin users check complete");
}
