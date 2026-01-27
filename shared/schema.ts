import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, decimal, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models
export * from "./models/auth";

// Enums
export const userRoleEnum = pgEnum("user_role", ["public", "burn_admin", "app_admin"]);
export const permitStatusEnum = pgEnum("permit_status", ["pending", "approved", "denied", "expired", "cancelled"]);
export const burnStatusEnum = pgEnum("burn_status", ["allowed", "restricted", "conditional"]);
export const burnTypeEnum = pgEnum("burn_type", ["debris", "agricultural", "land_clearing", "prescribed", "other"]);
export const completionStatusEnum = pgEnum("completion_status", ["submitted", "reviewed", "compliant", "non_compliant"]);

// User Roles table - extends auth users with role information
export const userRoles = pgTable("user_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  role: userRoleEnum("role").notNull().default("public"),
  jurisdictionId: varchar("jurisdiction_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Burn Zones table
export const burnZones = pgTable("burn_zones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  zipCodes: text("zip_codes").array(),
  county: varchar("county", { length: 100 }),
  state: varchar("state", { length: 50 }).notNull().default("CA"),
  status: burnStatusEnum("status").notNull().default("allowed"),
  windSpeedThreshold: integer("wind_speed_threshold").default(15),
  humidityThreshold: integer("humidity_threshold").default(25),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  radius: decimal("radius", { precision: 10, scale: 2 }),
  createdById: varchar("created_by_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Burn Permits table
export const burnPermits = pgTable("burn_permits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  permitNumber: varchar("permit_number", { length: 50 }).notNull().unique(),
  applicantId: varchar("applicant_id").notNull(),
  zoneId: varchar("zone_id"),
  
  // Property details
  propertyAddress: text("property_address").notNull(),
  propertyCity: varchar("property_city", { length: 100 }).notNull(),
  propertyZipCode: varchar("property_zip_code", { length: 10 }).notNull(),
  propertyLatitude: decimal("property_latitude", { precision: 10, scale: 7 }),
  propertyLongitude: decimal("property_longitude", { precision: 10, scale: 7 }),
  
  // Burn details
  burnType: burnTypeEnum("burn_type").notNull(),
  burnDescription: text("burn_description"),
  estimatedSize: decimal("estimated_size", { precision: 10, scale: 2 }),
  sizeUnit: varchar("size_unit", { length: 20 }).default("sq_ft"),
  plannedDate: timestamp("planned_date").notNull(),
  
  // Contact info
  contactName: varchar("contact_name", { length: 255 }).notNull(),
  contactPhone: varchar("contact_phone", { length: 20 }).notNull(),
  contactEmail: varchar("contact_email", { length: 255 }),
  
  // Status
  status: permitStatusEnum("status").notNull().default("pending"),
  reviewedById: varchar("reviewed_by_id"),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"),
  denialReason: text("denial_reason"),
  
  // Validity
  validFrom: timestamp("valid_from"),
  validUntil: timestamp("valid_until"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Burn Completion Reports table - for post-burn compliance tracking
export const burnCompletionReports = pgTable("burn_completion_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  permitId: varchar("permit_id").notNull(),
  submittedById: varchar("submitted_by_id").notNull(),
  
  // Burn execution details
  actualBurnDate: timestamp("actual_burn_date").notNull(),
  actualStartTime: varchar("actual_start_time", { length: 10 }),
  actualEndTime: varchar("actual_end_time", { length: 10 }),
  actualSize: decimal("actual_size", { precision: 10, scale: 2 }),
  sizeUnit: varchar("size_unit", { length: 20 }).default("sq_ft"),
  
  // Weather conditions during burn
  weatherConditions: text("weather_conditions"),
  windSpeed: integer("wind_speed"),
  temperature: integer("temperature"),
  humidity: integer("humidity"),
  
  // Compliance details
  fireContained: boolean("fire_contained").default(true),
  equipmentUsed: text("equipment_used"),
  personnelCount: integer("personnel_count"),
  safetyMeasures: text("safety_measures"),
  
  // Issues and notes
  issuesEncountered: boolean("issues_encountered").default(false),
  issueDescription: text("issue_description"),
  additionalNotes: text("additional_notes"),
  
  // Status tracking
  status: completionStatusEnum("status").notNull().default("submitted"),
  reviewedById: varchar("reviewed_by_id"),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"),
  complianceScore: integer("compliance_score"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Audit Logs table
export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: varchar("entity_id"),
  details: text("details"),
  ipAddress: varchar("ip_address", { length: 45 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const userRolesRelations = relations(userRoles, ({ one }) => ({
  jurisdiction: one(burnZones, {
    fields: [userRoles.jurisdictionId],
    references: [burnZones.id],
  }),
}));

export const burnZonesRelations = relations(burnZones, ({ many }) => ({
  permits: many(burnPermits),
  admins: many(userRoles),
}));

export const burnPermitsRelations = relations(burnPermits, ({ one, many }) => ({
  zone: one(burnZones, {
    fields: [burnPermits.zoneId],
    references: [burnZones.id],
  }),
  completionReports: many(burnCompletionReports),
}));

export const burnCompletionReportsRelations = relations(burnCompletionReports, ({ one }) => ({
  permit: one(burnPermits, {
    fields: [burnCompletionReports.permitId],
    references: [burnPermits.id],
  }),
}));

// Insert schemas
export const insertUserRoleSchema = createInsertSchema(userRoles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBurnZoneSchema = createInsertSchema(burnZones).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBurnPermitSchema = createInsertSchema(burnPermits).omit({
  id: true,
  permitNumber: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export const insertBurnCompletionReportSchema = createInsertSchema(burnCompletionReports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UserRole = typeof userRoles.$inferSelect;
export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;

export type BurnZone = typeof burnZones.$inferSelect;
export type InsertBurnZone = z.infer<typeof insertBurnZoneSchema>;

export type BurnPermit = typeof burnPermits.$inferSelect;
export type InsertBurnPermit = z.infer<typeof insertBurnPermitSchema>;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

export type BurnCompletionReport = typeof burnCompletionReports.$inferSelect;
export type InsertBurnCompletionReport = z.infer<typeof insertBurnCompletionReportSchema>;

// Frontend form schemas with validation
export const permitApplicationSchema = z.object({
  propertyAddress: z.string().min(5, "Address is required"),
  propertyCity: z.string().min(2, "City is required"),
  propertyZipCode: z.string().regex(/^\d{5}(-\d{4})?$/, "Invalid zip code"),
  propertyLatitude: z.number().optional(),
  propertyLongitude: z.number().optional(),
  burnType: z.enum(["debris", "agricultural", "land_clearing", "prescribed", "other"]),
  burnDescription: z.string().optional(),
  estimatedSize: z.number().positive("Size must be positive"),
  sizeUnit: z.enum(["sq_ft", "acres"]).default("sq_ft"),
  plannedDate: z.string().min(1, "Planned date is required"),
  contactName: z.string().min(2, "Contact name is required"),
  contactPhone: z.string().regex(/^[\d\s\-\+\(\)]+$/, "Invalid phone number"),
  contactEmail: z.string().email("Invalid email").optional().or(z.literal("")),
});

export type PermitApplicationFormData = z.infer<typeof permitApplicationSchema>;

// Completion report form schema
export const completionReportSchema = z.object({
  permitId: z.string().min(1, "Permit ID is required"),
  actualBurnDate: z.string().min(1, "Actual burn date is required"),
  actualStartTime: z.string().optional(),
  actualEndTime: z.string().optional(),
  actualSize: z.number().positive("Size must be positive").optional(),
  sizeUnit: z.enum(["sq_ft", "acres"]).default("sq_ft"),
  weatherConditions: z.string().optional(),
  windSpeed: z.number().min(0).max(100).optional(),
  temperature: z.number().min(-50).max(150).optional(),
  humidity: z.number().min(0).max(100).optional(),
  fireContained: z.boolean().default(true),
  equipmentUsed: z.string().optional(),
  personnelCount: z.number().min(1).optional(),
  safetyMeasures: z.string().optional(),
  issuesEncountered: z.boolean().default(false),
  issueDescription: z.string().optional(),
  additionalNotes: z.string().optional(),
});

export type CompletionReportFormData = z.infer<typeof completionReportSchema>;

// Weather data types
export interface WeatherData {
  temperature: number;
  humidity: number;
  windSpeed: number;
  windDirection: string;
  conditions: string;
  fireDanger: "low" | "moderate" | "high" | "extreme";
  aqi?: number;
}

// Burn status check result
export interface BurnStatusResult {
  canBurn: boolean;
  status: "allowed" | "restricted" | "conditional";
  zone?: BurnZone;
  weather?: WeatherData;
  reasons?: string[];
  detectedZipCode?: string;
}
