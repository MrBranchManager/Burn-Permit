import { db } from "./db";
import { users, userRoles, burnZones } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

interface SeedUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: "public" | "burn_admin" | "app_admin";
  jurisdictionCounty?: string;
}

const SEED_USERS: SeedUser[] = [
  {
    email: "public@demo.com",
    password: "PublicUser123!",
    firstName: "John",
    lastName: "Citizen",
    role: "public",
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
    email: "appadmin@demo.com",
    password: "AppAdmin123!",
    firstName: "Mike",
    lastName: "SystemAdmin",
    role: "app_admin",
  },
];

export async function seedUsers() {
  console.log("[SEED] Starting user seed...");
  
  for (const seedUser of SEED_USERS) {
    try {
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, seedUser.email))
        .limit(1);

      let userId: string;

      if (existingUser) {
        userId = existingUser.id;
        console.log(`[SEED] User already exists: ${seedUser.email}`);
      } else {
        const passwordHash = await bcrypt.hash(seedUser.password, SALT_ROUNDS);
        const [newUser] = await db
          .insert(users)
          .values({
            email: seedUser.email,
            passwordHash,
            firstName: seedUser.firstName,
            lastName: seedUser.lastName,
            emailVerified: true,
          })
          .returning();
        userId = newUser.id;
        console.log(`[SEED] Created user: ${seedUser.email}`);
      }

      const [existingRole] = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId))
        .limit(1);

      let jurisdictionId: string | undefined;
      if (seedUser.jurisdictionCounty) {
        const [zone] = await db
          .select()
          .from(burnZones)
          .where(eq(burnZones.county, seedUser.jurisdictionCounty))
          .limit(1);
        if (zone) {
          jurisdictionId = zone.id;
        }
      }

      if (!existingRole) {
        await db.insert(userRoles).values({
          userId,
          role: seedUser.role,
          jurisdictionId,
        });
        console.log(`[SEED] Assigned ${seedUser.role} role to: ${seedUser.email}`);
      } else if (existingRole.role !== seedUser.role) {
        await db
          .update(userRoles)
          .set({ role: seedUser.role, jurisdictionId })
          .where(eq(userRoles.userId, userId));
        console.log(`[SEED] Updated role to ${seedUser.role} for: ${seedUser.email}`);
      } else {
        console.log(`[SEED] Role already configured: ${seedUser.email} (${existingRole.role})`);
      }
    } catch (error) {
      console.error(`[SEED] Error seeding user ${seedUser.email}:`, error);
    }
  }
  
  console.log("[SEED] User seed complete");
  console.log("\n=== Demo Accounts ===");
  console.log("Public User:     public@demo.com / PublicUser123!");
  console.log("Burn Admin:      burnadmin@demo.com / BurnAdmin123!");
  console.log("App Admin:       appadmin@demo.com / AppAdmin123!");
  console.log("====================\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedUsers()
    .then(() => {
      console.log("Done!");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Error seeding users:", err);
      process.exit(1);
    });
}
