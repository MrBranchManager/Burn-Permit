import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertBurnZoneSchema, insertBurnPermitSchema, permitApplicationSchema, completionReportSchema } from "@shared/schema";
import { z } from "zod";

// Weather data helper
async function getWeatherData(lat?: number, lng?: number) {
  // Mock weather data for MVP - in production, integrate with OpenWeatherMap or NOAA API
  const baseTemp = 65 + Math.random() * 20;
  const humidity = 30 + Math.random() * 40;
  const windSpeed = 2 + Math.random() * 15;
  
  let fireDanger: "low" | "moderate" | "high" | "extreme" = "low";
  if (windSpeed > 15 || humidity < 20) {
    fireDanger = "extreme";
  } else if (windSpeed > 10 || humidity < 30) {
    fireDanger = "high";
  } else if (windSpeed > 7 || humidity < 40) {
    fireDanger = "moderate";
  }
  
  return {
    temperature: Math.round(baseTemp),
    humidity: Math.round(humidity),
    windSpeed: Math.round(windSpeed),
    windDirection: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.floor(Math.random() * 8)],
    conditions: humidity > 60 ? "Cloudy" : "Clear",
    fireDanger,
    aqi: 30 + Math.floor(Math.random() * 50),
  };
}

// Role checking middleware
function requireRole(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as any;
    if (!user?.claims?.sub) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const userRole = await storage.getUserRole(user.claims.sub);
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
  // Setup authentication first
  await setupAuth(app);
  registerAuthRoutes(app);

  // ==========================================
  // PUBLIC ENDPOINTS
  // ==========================================

  // Check burn status by location
  app.get("/api/burn-status", async (req, res) => {
    try {
      const { lat, lng, address } = req.query;
      
      let zone;
      let latitude = lat ? parseFloat(lat as string) : undefined;
      let longitude = lng ? parseFloat(lng as string) : undefined;
      
      if (latitude && longitude) {
        zone = await storage.getZoneByCoordinates(latitude, longitude);
      } else if (address) {
        // Extract zip code from address for simple matching
        const zipMatch = (address as string).match(/\d{5}/);
        if (zipMatch) {
          zone = await storage.getZoneByZipCode(zipMatch[0]);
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
      // Mock response for MVP
      res.json({
        address: `${lat}, ${lng}`,
        city: "Sample City",
        state: "CA",
        zipCode: "94102",
      });
    } catch (error) {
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
      const permits = await storage.getPermitsByApplicant(user.claims.sub);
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
        applicantId: user.claims.sub,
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
        user.claims.sub,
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
        reviewedById: user.claims.sub,
        reviewedAt: now,
        reviewNotes,
        denialReason: action === "deny" ? denialReason : undefined,
        validFrom: action === "approve" ? now : undefined,
        validUntil: action === "approve" ? validUntil : undefined,
      });
      
      await logAction(
        user.claims.sub,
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
        createdById: user.claims.sub,
      });
      
      await logAction(
        user.claims.sub,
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
        user.claims.sub,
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
        user.claims.sub,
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
        adminUser.claims.sub,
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
      if (userId === adminUser.claims.sub) {
        return res.status(400).json({ message: "Cannot remove your own admin privileges" });
      }
      
      await storage.deleteUserRole(userId);
      
      const user = await storage.getUser(userId);
      
      await logAction(
        adminUser.claims.sub,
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
      if (permit.applicantId !== user.claims.sub) {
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
        submittedById: user.claims.sub,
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
        user.claims.sub,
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
      const userRole = await storage.getUserRole(user.claims.sub);
      if (permit.applicantId !== user.claims.sub && !["burn_admin", "app_admin"].includes(userRole?.role || "")) {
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
        reviewedById: adminUser.claims.sub,
        reviewedAt: new Date(),
        reviewNotes,
        complianceScore: complianceScore ? parseInt(complianceScore) : undefined,
      });
      
      const permit = await storage.getPermit(report.permitId);
      
      await logAction(
        adminUser.claims.sub,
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
