import { db } from "./db";
import { burnZones } from "@shared/schema";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("Seeding burn zones...");

  const existingZones = await db.select().from(burnZones);
  if (existingZones.length > 0) {
    console.log("Zones already exist, skipping seed.");
    return;
  }

  await db.insert(burnZones).values([
    {
      name: "San Francisco Bay Area",
      description: "Covers the greater San Francisco Bay Area including San Mateo and Santa Clara counties.",
      zipCodes: ["94102", "94103", "94104", "94105", "94107", "94108", "94109", "94110", "94111", "94112"],
      county: "San Francisco",
      state: "CA",
      status: "allowed",
      windSpeedThreshold: 15,
      humidityThreshold: 25,
      latitude: "37.7749",
      longitude: "-122.4194",
      radius: "25",
    },
    {
      name: "Los Angeles County",
      description: "Covers Los Angeles County with high fire danger areas.",
      zipCodes: ["90001", "90002", "90003", "90004", "90005", "90006", "90007", "90008", "90010", "90012"],
      county: "Los Angeles",
      state: "CA",
      status: "conditional",
      windSpeedThreshold: 12,
      humidityThreshold: 30,
      latitude: "34.0522",
      longitude: "-118.2437",
      radius: "50",
    },
    {
      name: "Sacramento Valley",
      description: "Sacramento Valley region with agricultural zones.",
      zipCodes: ["95814", "95815", "95816", "95817", "95818", "95819", "95820", "95821", "95822", "95823"],
      county: "Sacramento",
      state: "CA",
      status: "allowed",
      windSpeedThreshold: 18,
      humidityThreshold: 20,
      latitude: "38.5816",
      longitude: "-121.4944",
      radius: "30",
    },
    {
      name: "San Diego County",
      description: "San Diego County coastal and inland areas.",
      zipCodes: ["92101", "92102", "92103", "92104", "92105", "92106", "92107", "92108", "92109", "92110"],
      county: "San Diego",
      state: "CA",
      status: "restricted",
      windSpeedThreshold: 10,
      humidityThreshold: 35,
      latitude: "32.7157",
      longitude: "-117.1611",
      radius: "40",
    },
    {
      name: "Fresno County",
      description: "Central Valley agricultural region.",
      zipCodes: ["93701", "93702", "93703", "93704", "93705", "93706", "93710", "93711", "93720", "93721"],
      county: "Fresno",
      state: "CA",
      status: "allowed",
      windSpeedThreshold: 20,
      humidityThreshold: 15,
      latitude: "36.7378",
      longitude: "-119.7871",
      radius: "35",
    },
  ]);

  console.log("Seed completed successfully.");
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
