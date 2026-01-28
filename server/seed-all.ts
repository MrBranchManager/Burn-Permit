import { seedUsers } from "./seed-users";
import { seedIdahoZones } from "./seed-idaho-zones";
import { db } from "./db";
import { burnZones } from "@shared/schema";

async function seedAll() {
  console.log("========================================");
  console.log("  Idaho Burn Permit System - Database Seed");
  console.log("========================================\n");

  try {
    const existingZones = await db.select().from(burnZones).limit(1);
    if (existingZones.length === 0) {
      console.log("[STEP 1/2] Seeding Idaho burn zones...");
      await seedIdahoZones();
    } else {
      console.log("[STEP 1/2] Burn zones already exist, skipping...");
    }

    console.log("\n[STEP 2/2] Seeding demo users...");
    await seedUsers();

    console.log("\n========================================");
    console.log("  Database seeding complete!");
    console.log("========================================\n");
  } catch (error) {
    console.error("Seed failed:", error);
    throw error;
  }
}

seedAll()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
