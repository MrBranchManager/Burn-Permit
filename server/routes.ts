import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { randomBytes } from "crypto";
import { storage } from "./storage";
import { setupCustomAuth, isAuthenticated } from "./auth/customAuth";
import { insertBurnZoneSchema, insertBurnPermitSchema, permitApplicationSchema, completionReportSchema } from "@shared/schema";
import { z } from "zod";

// Cryptographically secure password generator (POC)
function generateSecurePassword(length: number = 12): string {
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const numbers = "0123456789";
  const symbols = "!@#$%^&*";
  const allChars = lowercase + uppercase + numbers + symbols;
  
  // Ensure at least one of each category
  const bytes = randomBytes(length);
  let password = "";
  password += lowercase[bytes[0] % lowercase.length];
  password += uppercase[bytes[1] % uppercase.length];
  password += numbers[bytes[2] % numbers.length];
  password += symbols[bytes[3] % symbols.length];
  
  // Fill remaining characters
  for (let i = 4; i < length; i++) {
    password += allChars[bytes[i] % allChars.length];
  }
  
  // Shuffle the password (Fisher-Yates with crypto random)
  const shuffleBytes = randomBytes(length);
  const arr = password.split("");
  for (let i = arr.length - 1; i > 0; i--) {
    const j = shuffleBytes[i] % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.join("");
}

// Weather data helper - uses Open-Meteo API (free, no API key required)
async function getWeatherData(lat?: number, lng?: number) {
  // Default to Boise, ID if no coordinates
  const latitude = lat ?? 43.6150;
  const longitude = lng ?? -116.2023;
  
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FBoise`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo API error: ${response.status}`);
    }
    
    const data = await response.json();
    const current = data.current;
    
    const temperature = Math.round(current.temperature_2m);
    const humidity = Math.round(current.relative_humidity_2m);
    const windSpeed = Math.round(current.wind_speed_10m);
    const windDegrees = current.wind_direction_10m;
    const weatherCode = current.weather_code;
    
    // Convert wind degrees to compass direction
    const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const windDirection = directions[Math.round(windDegrees / 45) % 8];
    
    // Map weather codes to conditions
    const weatherConditions: Record<number, string> = {
      0: "Clear",
      1: "Mostly Clear",
      2: "Partly Cloudy",
      3: "Overcast",
      45: "Foggy",
      48: "Icy Fog",
      51: "Light Drizzle",
      53: "Drizzle",
      55: "Heavy Drizzle",
      61: "Light Rain",
      63: "Rain",
      65: "Heavy Rain",
      71: "Light Snow",
      73: "Snow",
      75: "Heavy Snow",
      80: "Light Showers",
      81: "Showers",
      82: "Heavy Showers",
      95: "Thunderstorm",
    };
    const conditions = weatherConditions[weatherCode] || "Unknown";
    
    // Calculate fire danger based on real conditions
    let fireDanger: "low" | "moderate" | "high" | "extreme" = "low";
    if (windSpeed > 20 || humidity < 15) {
      fireDanger = "extreme";
    } else if (windSpeed > 15 || humidity < 25) {
      fireDanger = "high";
    } else if (windSpeed > 10 || humidity < 35) {
      fireDanger = "moderate";
    }
    
    return {
      temperature,
      humidity,
      windSpeed,
      windDirection,
      conditions,
      fireDanger,
      aqi: null, // AQI requires a separate API
    };
  } catch (error) {
    console.error("Failed to fetch weather from Open-Meteo:", error);
    // Fallback to safe defaults if API fails
    return {
      temperature: 70,
      humidity: 40,
      windSpeed: 5,
      windDirection: "N",
      conditions: "Unknown",
      fireDanger: "moderate" as const,
      aqi: null,
    };
  }
}

// Reverse geocoding helper - uses BigDataCloud API (free, no API key required)
async function reverseGeocode(lat: number, lng: number) {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`BigDataCloud API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    return {
      address: data.locality ? `${data.locality}, ${data.principalSubdivisionCode || data.principalSubdivision}` : `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      city: data.locality || data.city || "",
      state: data.principalSubdivisionCode?.replace("US-", "") || data.principalSubdivision || "",
      zipCode: data.postcode || "",
      county: data.localityInfo?.administrative?.find((a: any) => a.adminLevel === 6)?.name || "",
    };
  } catch (error) {
    console.error("Failed to reverse geocode:", error);
    return {
      address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      city: "",
      state: "",
      zipCode: "",
      county: "",
    };
  }
}

// Role checking middleware
function requireRole(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as any;
    if (!user?.id) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const userRole = await storage.getUserRole(user.id);
    const role = userRole?.role;
    
    // If no role found and public is not in allowed roles, deny access
    if (!role) {
      if (!allowedRoles.includes("public")) {
        return res.status(403).json({ message: "Forbidden - insufficient permissions" });
      }
    } else if (!allowedRoles.includes(role)) {
      return res.status(403).json({ message: "Forbidden - insufficient permissions" });
    }
    
    (req as any).userRole = userRole;
    next();
  };
}

// Audit logging helper
async function logAction(
  userId: string,
  action: string,
  entityType: string,
  entityId?: string,
  details?: string,
  ipAddress?: string
) {
  try {
    await storage.createAuditLog({
      userId,
      action,
      entityType,
      entityId,
      details,
      ipAddress,
    });
  } catch (error) {
    console.error("Failed to create audit log:", error);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup custom authentication (email/password + OAuth)
  await setupCustomAuth(app);

  // ==========================================
  // AUTH USER ENDPOINT
  // ==========================================
  
  // Get current user with role
  app.get("/api/auth/user", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userRole = await storage.getUserRole(user.id);
      
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        role: userRole?.role || "public"
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // ==========================================
  // PUBLIC ENDPOINTS
  // ==========================================

  // Check burn status by location
  app.get("/api/burn-status", async (req, res) => {
    try {
      const { lat, lng, address } = req.query;
      
      let zone;
      let detectedZipCode: string | undefined;
      let latitude = lat ? parseFloat(lat as string) : undefined;
      let longitude = lng ? parseFloat(lng as string) : undefined;
      
      if (latitude && longitude) {
        // First try to get ZIP code via reverse geocoding
        const geoData = await reverseGeocode(latitude, longitude);
        detectedZipCode = geoData.zipCode;
        
        if (detectedZipCode) {
          zone = await storage.getZoneByZipCode(detectedZipCode);
        }
        
        // Fall back to coordinate-based lookup if no ZIP match
        if (!zone) {
          zone = await storage.getZoneByCoordinates(latitude, longitude);
        }
      } else if (address) {
        // Extract zip code from address for simple matching
        const zipMatch = (address as string).match(/\d{5}/);
        if (zipMatch) {
          detectedZipCode = zipMatch[0];
          zone = await storage.getZoneByZipCode(detectedZipCode);
        }
      }
      
      const weather = await getWeatherData(latitude, longitude);
      
      // Determine burn status based on zone and weather
      let status: "allowed" | "restricted" | "conditional" = "allowed";
      let canBurn = true;
      const reasons: string[] = [];
      
      if (zone) {
        if (zone.status === "restricted") {
          status = "restricted";
          canBurn = false;
          reasons.push("Zone is currently restricted by administrator");
        } else if (zone.status === "conditional") {
          status = "conditional";
        }
        
        // Check weather conditions against zone thresholds
        if (weather.windSpeed > (zone.windSpeedThreshold || 15)) {
          status = "restricted";
          canBurn = false;
          reasons.push(`Wind speed (${weather.windSpeed} mph) exceeds threshold (${zone.windSpeedThreshold || 15} mph)`);
        }
        
        if (weather.humidity < (zone.humidityThreshold || 25)) {
          status = "restricted";
          canBurn = false;
          reasons.push(`Humidity (${weather.humidity}%) below minimum threshold (${zone.humidityThreshold || 25}%)`);
        }
      } else {
        // No zone found - use default weather-based rules
        if (weather.fireDanger === "extreme" || weather.fireDanger === "high") {
          status = "restricted";
          canBurn = false;
          reasons.push(`Fire danger level is ${weather.fireDanger}`);
        } else if (weather.fireDanger === "moderate") {
          status = "conditional";
          reasons.push("Moderate fire danger - exercise caution");
        }
      }
      
      if (canBurn && reasons.length === 0) {
        reasons.push("Weather conditions are favorable for burning");
      }
      
      res.json({
        canBurn,
        status,
        zone,
        weather,
        reasons,
        detectedZipCode,
      });
    } catch (error) {
      console.error("Error checking burn status:", error);
      res.status(500).json({ message: "Failed to check burn status" });
    }
  });

  // Get current weather
  app.get("/api/weather/current", async (req, res) => {
    try {
      const { lat, lng } = req.query;
      const weather = await getWeatherData(
        lat ? parseFloat(lat as string) : undefined,
        lng ? parseFloat(lng as string) : undefined
      );
      res.json(weather);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch weather data" });
    }
  });

  // Geocode - reverse lookup (coordinates to address)
  app.get("/api/geocode/reverse", async (req, res) => {
    try {
      const { lat, lng } = req.query;
      if (!lat || !lng) {
        return res.status(400).json({ message: "Latitude and longitude are required" });
      }
      
      const latitude = parseFloat(lat as string);
      const longitude = parseFloat(lng as string);
      
      if (isNaN(latitude) || isNaN(longitude)) {
        return res.status(400).json({ message: "Invalid coordinates" });
      }
      
      const geoData = await reverseGeocode(latitude, longitude);
      res.json(geoData);
    } catch (error) {
      console.error("Geocode error:", error);
      res.status(500).json({ message: "Failed to geocode location" });
    }
  });

  // ==========================================
  // AUTHENTICATED USER ENDPOINTS
  // ==========================================

  // Get user's permits
  app.get("/api/permits/my", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const permits = await storage.getPermitsByApplicant(user.id);
      res.json(permits);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch permits" });
    }
  });

  // Create new permit application
  app.post("/api/permits", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const validatedData = permitApplicationSchema.parse(req.body);
      
      // Find zone for this location
      let zoneId;
      const zipMatch = validatedData.propertyZipCode;
      if (zipMatch) {
        const zone = await storage.getZoneByZipCode(zipMatch);
        zoneId = zone?.id;
      }
      
      const permit = await storage.createPermit({
        applicantId: user.id,
        zoneId,
        propertyAddress: validatedData.propertyAddress,
        propertyCity: validatedData.propertyCity,
        propertyZipCode: validatedData.propertyZipCode,
        propertyLatitude: validatedData.propertyLatitude?.toString(),
        propertyLongitude: validatedData.propertyLongitude?.toString(),
        burnType: validatedData.burnType,
        burnDescription: validatedData.burnDescription,
        estimatedSize: validatedData.estimatedSize.toString(),
        sizeUnit: validatedData.sizeUnit,
        plannedDate: new Date(validatedData.plannedDate),
        contactName: validatedData.contactName,
        contactPhone: validatedData.contactPhone,
        contactEmail: validatedData.contactEmail,
        status: "pending",
      });
      
      await logAction(
        user.id,
        "create",
        "permit",
        permit.id,
        `Created permit application for ${validatedData.propertyAddress}`,
        req.ip
      );
      
      res.status(201).json(permit);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating permit:", error);
      res.status(500).json({ message: "Failed to create permit" });
    }
  });

  // Get single permit
  app.get("/api/permits/:id", isAuthenticated, async (req, res) => {
    try {
      const permit = await storage.getPermit(req.params.id);
      if (!permit) {
        return res.status(404).json({ message: "Permit not found" });
      }
      res.json(permit);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch permit" });
    }
  });

  // Download permit PDF (placeholder)
  app.get("/api/permits/:id/pdf", isAuthenticated, async (req, res) => {
    try {
      const permit = await storage.getPermit(req.params.id);
      if (!permit) {
        return res.status(404).json({ message: "Permit not found" });
      }
      
      if (permit.status !== "approved") {
        return res.status(400).json({ message: "Permit is not approved" });
      }
      
      // For MVP, return a simple text response
      // In production, generate actual PDF
      res.setHeader("Content-Type", "text/plain");
      res.setHeader("Content-Disposition", `attachment; filename=permit-${permit.permitNumber}.txt`);
      res.send(`
BURN PERMIT
===========
Permit Number: ${permit.permitNumber}
Status: APPROVED

Property: ${permit.propertyAddress}, ${permit.propertyCity}, ${permit.propertyZipCode}
Contact: ${permit.contactName} - ${permit.contactPhone}
Burn Type: ${permit.burnType}
Planned Date: ${permit.plannedDate}
Valid Until: ${permit.validUntil}

This permit authorizes controlled burning at the specified location.
Always check current conditions before burning.
      `);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  });

  // ==========================================
  // BURN ADMIN ENDPOINTS
  // ==========================================

  // Get admin dashboard stats
  app.get("/api/admin/stats", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const [activePermits, pendingReviews, restrictedZones, totalZones] = await Promise.all([
        storage.countActivePermits(),
        storage.countPermits("pending"),
        storage.countRestrictedZones(),
        storage.countZones(),
      ]);
      
      res.json({
        activePermits,
        pendingReviews,
        restrictedZones,
        totalZones,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Get all permits (for admin review)
  app.get("/api/admin/permits", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const { status, limit } = req.query;
      const permits = await storage.getAllPermits({
        status: status as string | undefined,
      });
      res.json(limit ? permits.slice(0, parseInt(limit as string)) : permits);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch permits" });
    }
  });

  // Review permit (approve/deny)
  app.patch("/api/admin/permits/:id/review", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const user = req.user as any;
      const { action, reviewNotes, denialReason } = req.body;
      
      if (!["approve", "deny"].includes(action)) {
        return res.status(400).json({ message: "Invalid action" });
      }
      
      const permit = await storage.getPermit(req.params.id);
      if (!permit) {
        return res.status(404).json({ message: "Permit not found" });
      }
      
      if (permit.status !== "pending") {
        return res.status(400).json({ message: "Permit has already been reviewed" });
      }
      
      const now = new Date();
      const validUntil = new Date(permit.plannedDate);
      validUntil.setDate(validUntil.getDate() + 1); // Valid for 1 day after planned date
      
      const updated = await storage.updatePermit(req.params.id, {
        status: action === "approve" ? "approved" : "denied",
        reviewedById: user.id,
        reviewedAt: now,
        reviewNotes,
        denialReason: action === "deny" ? denialReason : undefined,
        validFrom: action === "approve" ? now : undefined,
        validUntil: action === "approve" ? validUntil : undefined,
      });
      
      await logAction(
        user.id,
        action,
        "permit",
        req.params.id,
        `${action === "approve" ? "Approved" : "Denied"} permit ${permit.permitNumber}${denialReason ? `: ${denialReason}` : ""}`,
        req.ip
      );
      
      res.json(updated);
    } catch (error) {
      console.error("Error reviewing permit:", error);
      res.status(500).json({ message: "Failed to review permit" });
    }
  });

  // Get all zones
  app.get("/api/admin/zones", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const zones = await storage.getAllZones();
      res.json(zones);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch zones" });
    }
  });

  // Create zone
  app.post("/api/admin/zones", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const user = req.user as any;
      const validatedData = insertBurnZoneSchema.parse(req.body);
      
      const zone = await storage.createZone({
        ...validatedData,
        createdById: user.id,
      });
      
      await logAction(
        user.id,
        "create",
        "zone",
        zone.id,
        `Created zone: ${zone.name}`,
        req.ip
      );
      
      res.status(201).json(zone);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create zone" });
    }
  });

  // Update zone
  app.patch("/api/admin/zones/:id", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const user = req.user as any;
      const zone = await storage.getZone(req.params.id);
      
      if (!zone) {
        return res.status(404).json({ message: "Zone not found" });
      }
      
      const updated = await storage.updateZone(req.params.id, req.body);
      
      await logAction(
        user.id,
        "update",
        "zone",
        req.params.id,
        `Updated zone: ${zone.name}${req.body.status ? ` - Status: ${req.body.status}` : ""}`,
        req.ip
      );
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update zone" });
    }
  });

  // Delete zone
  app.delete("/api/admin/zones/:id", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const user = req.user as any;
      const zone = await storage.getZone(req.params.id);
      
      if (!zone) {
        return res.status(404).json({ message: "Zone not found" });
      }
      
      await storage.deleteZone(req.params.id);
      
      await logAction(
        user.id,
        "delete",
        "zone",
        req.params.id,
        `Deleted zone: ${zone.name}`,
        req.ip
      );
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete zone" });
    }
  });

  // ==========================================
  // APP ADMIN ENDPOINTS
  // ==========================================

  // Get app admin stats
  app.get("/api/app-admin/stats", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const [burnAdmins, appAdmins, totalZones, totalPermits, recentAuditLogs] = await Promise.all([
        storage.countUsersByRole("burn_admin"),
        storage.countUsersByRole("app_admin"),
        storage.countZones(),
        storage.countPermits(),
        storage.countRecentAuditLogs(30),
      ]);
      
      // Count total users from the users table
      const users = await storage.getAllUsers();
      
      res.json({
        totalUsers: users.length,
        burnAdmins,
        appAdmins,
        totalZones,
        totalPermits,
        recentAuditLogs,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Get all users
  app.get("/api/app-admin/users", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const { role } = req.query;
      const users = await storage.getAllUsers(role as string | undefined);
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Add admin role to user
  app.post("/api/app-admin/users/add-admin", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const adminUser = req.user as any;
      const { email, role, jurisdictionId } = req.body;
      
      if (!email || !role) {
        return res.status(400).json({ message: "Email and role are required" });
      }
      
      if (!["burn_admin", "app_admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      
      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ message: "User not found. They must sign in first." });
      }
      
      // Check if user already has a role
      const existingRole = await storage.getUserRole(user.id);
      if (existingRole) {
        return res.status(400).json({ message: "User already has an admin role" });
      }
      
      // Create the role
      const newRole = await storage.createUserRole({
        userId: user.id,
        role,
        jurisdictionId: role === "burn_admin" ? jurisdictionId : undefined,
      });
      
      await logAction(
        adminUser.id,
        "create",
        "role",
        newRole.id,
        `Granted ${role} role to ${email}`,
        req.ip
      );
      
      res.status(201).json({ ...user, role: newRole });
    } catch (error) {
      console.error("Error adding admin:", error);
      res.status(500).json({ message: "Failed to add admin" });
    }
  });

  // Remove admin role from user
  app.delete("/api/app-admin/users/:userId/role", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const adminUser = req.user as any;
      const { userId } = req.params;
      
      const userRole = await storage.getUserRole(userId);
      if (!userRole) {
        return res.status(404).json({ message: "User role not found" });
      }
      
      // Prevent self-demotion
      if (userId === adminUser.id) {
        return res.status(400).json({ message: "Cannot remove your own admin privileges" });
      }
      
      await storage.deleteUserRole(userId);
      
      const user = await storage.getUser(userId);
      
      await logAction(
        adminUser.id,
        "delete",
        "role",
        userRole.id,
        `Removed ${userRole.role} role from ${user?.email || userId}`,
        req.ip
      );
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to remove role" });
    }
  });

  // Get all users with passwords (POC only)
  app.get("/api/app-admin/users/with-passwords", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const users = await storage.getAllUsersWithPasswords();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users with passwords" });
    }
  });

  // Create single user with auto-generated password
  app.post("/api/app-admin/users/create", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const adminUser = req.user as any;
      const { email, role, jurisdictionId, firstName, lastName } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      
      if (!role || !["public", "burn_admin", "app_admin"].includes(role)) {
        return res.status(400).json({ message: "Valid role is required (public, burn_admin, app_admin)" });
      }
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      // Generate cryptographically secure password
      const plaintextPassword = generateSecurePassword(12);
      
      // Hash the password
      const bcrypt = await import("bcryptjs");
      const passwordHash = await bcrypt.hash(plaintextPassword, 12);
      
      // Create user with role
      const { user, userRole } = await storage.createUserWithRole(
        email,
        passwordHash,
        plaintextPassword,
        role,
        role === "burn_admin" ? jurisdictionId : undefined,
        firstName,
        lastName
      );
      
      await logAction(
        adminUser.id,
        "create",
        "user",
        user.id,
        `Created user ${email} with role ${role}`,
        req.ip
      );
      
      res.status(201).json({ 
        user: { ...user, plaintextPassword },
        role: userRole 
      });
    } catch (error: any) {
      console.error("Create user error:", error);
      res.status(500).json({ message: error.message || "Failed to create user" });
    }
  });

  // Bulk create users
  app.post("/api/app-admin/users/bulk-create", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const adminUser = req.user as any;
      const { users: userList } = req.body;
      
      if (!Array.isArray(userList) || userList.length === 0) {
        return res.status(400).json({ message: "Users array is required" });
      }
      
      const bcrypt = await import("bcryptjs");
      const results: { success: any[]; failed: any[] } = { success: [], failed: [] };
      
      for (const userData of userList) {
        try {
          const { email, role, jurisdictionId, firstName, lastName } = userData;
          
          if (!email) {
            results.failed.push({ email: userData.email || "unknown", reason: "Email is required" });
            continue;
          }
          
          if (!role || !["public", "burn_admin", "app_admin"].includes(role)) {
            results.failed.push({ email, reason: "Invalid role" });
            continue;
          }
          
          // Check if user already exists
          const existingUser = await storage.getUserByEmail(email);
          if (existingUser) {
            results.failed.push({ email, reason: "User already exists" });
            continue;
          }
          
          // Generate cryptographically secure password
          const plaintextPassword = generateSecurePassword(12);
          
          const passwordHash = await bcrypt.hash(plaintextPassword, 12);
          
          const { user, userRole } = await storage.createUserWithRole(
            email,
            passwordHash,
            plaintextPassword,
            role,
            role === "burn_admin" ? jurisdictionId : undefined,
            firstName,
            lastName
          );
          
          results.success.push({ 
            email, 
            password: plaintextPassword, 
            role,
            userId: user.id 
          });
          
          await logAction(
            adminUser.id,
            "create",
            "user",
            user.id,
            `Bulk created user ${email} with role ${role}`,
            req.ip
          );
        } catch (err: any) {
          results.failed.push({ email: userData.email || "unknown", reason: err.message || "Unknown error" });
        }
      }
      
      res.status(201).json(results);
    } catch (error: any) {
      console.error("Bulk create users error:", error);
      res.status(500).json({ message: error.message || "Failed to bulk create users" });
    }
  });

  // Get audit logs
  app.get("/api/app-admin/audit-logs", isAuthenticated, requireRole("app_admin"), async (req, res) => {
    try {
      const { action, entityType, limit } = req.query;
      const logs = await storage.getAuditLogs({
        action: action as string | undefined,
        entityType: entityType as string | undefined,
        limit: limit ? parseInt(limit as string) : 100,
      });
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // ==========================================
  // COMPLETION REPORTS (Post-burn reporting)
  // ==========================================

  // Submit a completion report (permit holder)
  app.post("/api/completion-reports", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const data = completionReportSchema.parse(req.body);
      
      // Get the permit to verify ownership
      const permit = await storage.getPermit(data.permitId);
      if (!permit) {
        return res.status(404).json({ message: "Permit not found" });
      }
      
      // Verify the user owns this permit
      if (permit.applicantId !== user.id) {
        return res.status(403).json({ message: "You can only submit reports for your own permits" });
      }
      
      // Check if a report already exists for this permit
      const existingReport = await storage.getCompletionReportByPermit(data.permitId);
      if (existingReport) {
        return res.status(400).json({ message: "A completion report already exists for this permit" });
      }
      
      // Verify permit is approved
      if (permit.status !== "approved") {
        return res.status(400).json({ message: "Can only submit reports for approved permits" });
      }
      
      const report = await storage.createCompletionReport({
        permitId: data.permitId,
        submittedById: user.id,
        actualBurnDate: new Date(data.actualBurnDate),
        actualStartTime: data.actualStartTime,
        actualEndTime: data.actualEndTime,
        actualSize: data.actualSize?.toString(),
        sizeUnit: data.sizeUnit,
        weatherConditions: data.weatherConditions,
        windSpeed: data.windSpeed,
        temperature: data.temperature,
        humidity: data.humidity,
        fireContained: data.fireContained,
        equipmentUsed: data.equipmentUsed,
        personnelCount: data.personnelCount,
        safetyMeasures: data.safetyMeasures,
        issuesEncountered: data.issuesEncountered,
        issueDescription: data.issueDescription,
        additionalNotes: data.additionalNotes,
        status: "submitted",
      });
      
      await logAction(
        user.id,
        "create",
        "completion_report",
        report.id,
        `Submitted completion report for permit ${permit.permitNumber}`,
        req.ip
      );
      
      res.status(201).json(report);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating completion report:", error);
      res.status(500).json({ message: "Failed to submit completion report" });
    }
  });

  // Get completion report for a specific permit (permit holder)
  app.get("/api/permits/:permitId/completion-report", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const { permitId } = req.params;
      
      const permit = await storage.getPermit(permitId);
      if (!permit) {
        return res.status(404).json({ message: "Permit not found" });
      }
      
      // Verify ownership or admin access
      const userRole = await storage.getUserRole(user.id);
      if (permit.applicantId !== user.id && !["burn_admin", "app_admin"].includes(userRole?.role || "")) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const report = await storage.getCompletionReportByPermit(permitId);
      
      res.json(report || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch completion report" });
    }
  });

  // Get all completion reports (burn admin)
  app.get("/api/admin/completion-reports", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const { status, limit } = req.query;
      const reports = await storage.getAllCompletionReports({
        status: status as string | undefined,
        limit: limit ? parseInt(limit as string) : undefined,
      });
      
      // Enrich with permit info
      const enrichedReports = await Promise.all(
        reports.map(async (report) => {
          const permit = await storage.getPermit(report.permitId);
          const submitter = await storage.getUser(report.submittedById);
          return {
            ...report,
            permit: permit ? {
              permitNumber: permit.permitNumber,
              propertyAddress: permit.propertyAddress,
              propertyCity: permit.propertyCity,
              burnType: permit.burnType,
            } : null,
            submitter: submitter ? {
              firstName: submitter.firstName,
              lastName: submitter.lastName,
              email: submitter.email,
            } : null,
          };
        })
      );
      
      res.json(enrichedReports);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch completion reports" });
    }
  });

  // Review a completion report (burn admin)
  app.patch("/api/admin/completion-reports/:id/review", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const adminUser = req.user as any;
      const { id } = req.params;
      const { status, reviewNotes, complianceScore } = req.body;
      
      if (!["reviewed", "compliant", "non_compliant"].includes(status)) {
        return res.status(400).json({ message: "Invalid status. Must be: reviewed, compliant, or non_compliant" });
      }
      
      const report = await storage.getCompletionReport(id);
      if (!report) {
        return res.status(404).json({ message: "Completion report not found" });
      }
      
      const updated = await storage.updateCompletionReport(id, {
        status,
        reviewedById: adminUser.id,
        reviewedAt: new Date(),
        reviewNotes,
        complianceScore: complianceScore ? parseInt(complianceScore) : undefined,
      });
      
      const permit = await storage.getPermit(report.permitId);
      
      await logAction(
        adminUser.id,
        "review",
        "completion_report",
        id,
        `Reviewed completion report for permit ${permit?.permitNumber || report.permitId}: ${status}`,
        req.ip
      );
      
      res.json(updated);
    } catch (error) {
      console.error("Error reviewing completion report:", error);
      res.status(500).json({ message: "Failed to review completion report" });
    }
  });

  // Get compliance dashboard stats (burn admin)
  app.get("/api/admin/compliance-stats", isAuthenticated, requireRole("burn_admin", "app_admin"), async (req, res) => {
    try {
      const [
        totalReports,
        pendingReviews,
        compliantCount,
        nonCompliantCount,
        activePermits,
      ] = await Promise.all([
        storage.countCompletionReports(),
        storage.countPendingReviews(),
        storage.countCompletionReports("compliant"),
        storage.countCompletionReports("non_compliant"),
        storage.countActivePermits(),
      ]);
      
      res.json({
        totalReports,
        pendingReviews,
        compliantCount,
        nonCompliantCount,
        activePermits,
        complianceRate: totalReports > 0 
          ? Math.round((compliantCount / (compliantCount + nonCompliantCount)) * 100) || 0
          : 0,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch compliance stats" });
    }
  });

  return httpServer;
}
