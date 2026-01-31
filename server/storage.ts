import { 
  users, 
  userRoles, 
  burnZones, 
  burnPermits, 
  auditLogs,
  burnCompletionReports,
  type User, 
  type UpsertUser,
  type UserRole,
  type InsertUserRole,
  type BurnZone,
  type InsertBurnZone,
  type BurnPermit,
  type InsertBurnPermit,
  type AuditLog,
  type InsertAuditLog,
  type BurnCompletionReport,
  type InsertBurnCompletionReport
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, ilike, or } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(roleFilter?: string): Promise<(User & { role?: UserRole })[]>;
  getAllUsersWithPasswords(): Promise<(User & { role?: UserRole })[]>;
  createUserWithPassword(email: string, passwordHash: string, plaintextPassword: string, firstName?: string, lastName?: string): Promise<User>;
  createUserWithRole(email: string, passwordHash: string, plaintextPassword: string, role: string, jurisdictionId?: string, firstName?: string, lastName?: string): Promise<{ user: User; userRole: UserRole }>;
  
  // User Role operations
  getUserRole(userId: string): Promise<UserRole | undefined>;
  createUserRole(role: InsertUserRole): Promise<UserRole>;
  updateUserRole(userId: string, updates: Partial<InsertUserRole>): Promise<UserRole | undefined>;
  deleteUserRole(userId: string): Promise<void>;
  countUsersByRole(role: string): Promise<number>;
  
  // Burn Zone operations
  getAllZones(): Promise<BurnZone[]>;
  getZone(id: string): Promise<BurnZone | undefined>;
  getZoneByZipCode(zipCode: string): Promise<BurnZone | undefined>;
  getZoneByCoordinates(lat: number, lng: number): Promise<BurnZone | undefined>;
  createZone(zone: InsertBurnZone): Promise<BurnZone>;
  updateZone(id: string, updates: Partial<InsertBurnZone>): Promise<BurnZone | undefined>;
  deleteZone(id: string): Promise<void>;
  countZones(): Promise<number>;
  countRestrictedZones(): Promise<number>;
  
  // Burn Permit operations
  getAllPermits(filters?: { status?: string; applicantId?: string }): Promise<BurnPermit[]>;
  getPermit(id: string): Promise<BurnPermit | undefined>;
  getPermitByNumber(permitNumber: string): Promise<BurnPermit | undefined>;
  getPermitsByApplicant(applicantId: string): Promise<BurnPermit[]>;
  createPermit(permit: InsertBurnPermit): Promise<BurnPermit>;
  updatePermit(id: string, updates: Partial<InsertBurnPermit>): Promise<BurnPermit | undefined>;
  countPermits(status?: string): Promise<number>;
  countActivePermits(): Promise<number>;
  
  // Audit Log operations
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(filters?: { action?: string; entityType?: string; limit?: number }): Promise<AuditLog[]>;
  countRecentAuditLogs(days: number): Promise<number>;
  
  // Burn Completion Report operations
  createCompletionReport(report: InsertBurnCompletionReport): Promise<BurnCompletionReport>;
  getCompletionReport(id: string): Promise<BurnCompletionReport | undefined>;
  getCompletionReportByPermit(permitId: string): Promise<BurnCompletionReport | undefined>;
  getAllCompletionReports(filters?: { status?: string; limit?: number }): Promise<BurnCompletionReport[]>;
  updateCompletionReport(id: string, updates: Partial<InsertBurnCompletionReport>): Promise<BurnCompletionReport | undefined>;
  countCompletionReports(status?: string): Promise<number>;
  countPendingReviews(): Promise<number>;
}

function generatePermitNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BP-${year}-${random}`;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllUsers(roleFilter?: string): Promise<(User & { role?: UserRole })[]> {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const roles = await db.select().from(userRoles);
    
    const roleMap = new Map(roles.map(r => [r.userId, r]));
    
    let result = allUsers.map(user => ({
      ...user,
      role: roleMap.get(user.id),
    }));
    
    if (roleFilter && roleFilter !== "all") {
      result = result.filter(user => {
        if (roleFilter === "public") {
          return !user.role || user.role.role === "public";
        }
        return user.role?.role === roleFilter;
      });
    }
    
    return result;
  }

  async getAllUsersWithPasswords(): Promise<(User & { role?: UserRole })[]> {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const roles = await db.select().from(userRoles);
    const zones = await db.select().from(burnZones);
    
    const roleMap = new Map(roles.map(r => [r.userId, r]));
    const zoneMap = new Map(zones.map(z => [z.id, z]));
    
    return allUsers.map(user => {
      const userRole = roleMap.get(user.id);
      return {
        ...user,
        role: userRole ? {
          ...userRole,
          jurisdiction: userRole.jurisdictionId ? zoneMap.get(userRole.jurisdictionId) : undefined
        } : undefined,
      };
    });
  }

  async createUserWithPassword(email: string, passwordHash: string, plaintextPassword: string, firstName?: string, lastName?: string): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        plaintextPassword,
        firstName,
        lastName,
        emailVerified: true, // Admin-created users are pre-verified
      })
      .returning();
    return user;
  }

  async createUserWithRole(
    email: string, 
    passwordHash: string, 
    plaintextPassword: string, 
    role: string, 
    jurisdictionId?: string, 
    firstName?: string, 
    lastName?: string
  ): Promise<{ user: User; userRole: UserRole }> {
    // Create user first
    const user = await this.createUserWithPassword(email, passwordHash, plaintextPassword, firstName, lastName);
    
    // Then create role
    const userRole = await this.createUserRole({
      userId: user.id,
      role: role as any,
      jurisdictionId,
    });
    
    return { user, userRole };
  }

  // User Role operations
  async getUserRole(userId: string): Promise<UserRole | undefined> {
    const [role] = await db.select().from(userRoles).where(eq(userRoles.userId, userId));
    return role;
  }

  async createUserRole(role: InsertUserRole): Promise<UserRole> {
    const [newRole] = await db.insert(userRoles).values(role).returning();
    return newRole;
  }

  async updateUserRole(userId: string, updates: Partial<InsertUserRole>): Promise<UserRole | undefined> {
    const [updated] = await db
      .update(userRoles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userRoles.userId, userId))
      .returning();
    return updated;
  }

  async deleteUserRole(userId: string): Promise<void> {
    await db.delete(userRoles).where(eq(userRoles.userId, userId));
  }

  async countUsersByRole(role: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(userRoles)
      .where(eq(userRoles.role, role as any));
    return Number(result[0]?.count || 0);
  }

  // Burn Zone operations
  async getAllZones(): Promise<BurnZone[]> {
    return db.select().from(burnZones).orderBy(burnZones.name);
  }

  async getZone(id: string): Promise<BurnZone | undefined> {
    const [zone] = await db.select().from(burnZones).where(eq(burnZones.id, id));
    return zone;
  }

  async getZoneByZipCode(zipCode: string): Promise<BurnZone | undefined> {
    const zones = await db.select().from(burnZones);
    return zones.find(zone => zone.zipCodes?.includes(zipCode));
  }

  async getZoneByCoordinates(lat: number, lng: number): Promise<BurnZone | undefined> {
    const zones = await db.select().from(burnZones);
    
    for (const zone of zones) {
      if (zone.latitude && zone.longitude && zone.radius) {
        const distance = this.calculateDistance(
          lat, lng,
          parseFloat(zone.latitude),
          parseFloat(zone.longitude)
        );
        if (distance <= parseFloat(zone.radius)) {
          return zone;
        }
      }
    }
    
    return zones[0];
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 3959;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  async createZone(zone: InsertBurnZone): Promise<BurnZone> {
    const [newZone] = await db.insert(burnZones).values(zone).returning();
    return newZone;
  }

  async updateZone(id: string, updates: Partial<InsertBurnZone>): Promise<BurnZone | undefined> {
    const [updated] = await db
      .update(burnZones)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(burnZones.id, id))
      .returning();
    return updated;
  }

  async deleteZone(id: string): Promise<void> {
    await db.delete(burnZones).where(eq(burnZones.id, id));
  }

  async countZones(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(burnZones);
    return Number(result[0]?.count || 0);
  }

  async countRestrictedZones(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(burnZones)
      .where(eq(burnZones.status, "restricted"));
    return Number(result[0]?.count || 0);
  }

  // Burn Permit operations
  async getAllPermits(filters?: { status?: string; applicantId?: string }): Promise<BurnPermit[]> {
    let query = db.select().from(burnPermits);
    
    if (filters?.status) {
      query = query.where(eq(burnPermits.status, filters.status as any)) as any;
    }
    if (filters?.applicantId) {
      query = query.where(eq(burnPermits.applicantId, filters.applicantId)) as any;
    }
    
    return query.orderBy(desc(burnPermits.createdAt));
  }

  async getPermit(id: string): Promise<BurnPermit | undefined> {
    const [permit] = await db.select().from(burnPermits).where(eq(burnPermits.id, id));
    return permit;
  }

  async getPermitByNumber(permitNumber: string): Promise<BurnPermit | undefined> {
    const [permit] = await db.select().from(burnPermits).where(eq(burnPermits.permitNumber, permitNumber));
    return permit;
  }

  async getPermitsByApplicant(applicantId: string): Promise<BurnPermit[]> {
    return db
      .select()
      .from(burnPermits)
      .where(eq(burnPermits.applicantId, applicantId))
      .orderBy(desc(burnPermits.createdAt));
  }

  async createPermit(permit: InsertBurnPermit): Promise<BurnPermit> {
    const permitNumber = generatePermitNumber();
    const [newPermit] = await db
      .insert(burnPermits)
      .values({ ...permit, permitNumber })
      .returning();
    return newPermit;
  }

  async updatePermit(id: string, updates: Partial<InsertBurnPermit>): Promise<BurnPermit | undefined> {
    const [updated] = await db
      .update(burnPermits)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(burnPermits.id, id))
      .returning();
    return updated;
  }

  async countPermits(status?: string): Promise<number> {
    let query = db.select({ count: sql<number>`count(*)` }).from(burnPermits);
    if (status) {
      query = query.where(eq(burnPermits.status, status as any)) as any;
    }
    const result = await query;
    return Number(result[0]?.count || 0);
  }

  async countActivePermits(): Promise<number> {
    const now = new Date();
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(burnPermits)
      .where(
        and(
          eq(burnPermits.status, "approved"),
          sql`${burnPermits.validUntil} > ${now}`
        )
      );
    return Number(result[0]?.count || 0);
  }

  // Audit Log operations
  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [newLog] = await db.insert(auditLogs).values(log).returning();
    return newLog;
  }

  async getAuditLogs(filters?: { action?: string; entityType?: string; limit?: number }): Promise<AuditLog[]> {
    let query = db.select().from(auditLogs);
    
    if (filters?.action) {
      query = query.where(eq(auditLogs.action, filters.action)) as any;
    }
    if (filters?.entityType) {
      query = query.where(eq(auditLogs.entityType, filters.entityType)) as any;
    }
    
    query = query.orderBy(desc(auditLogs.createdAt)) as any;
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    return query;
  }

  async countRecentAuditLogs(days: number): Promise<number> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(auditLogs)
      .where(sql`${auditLogs.createdAt} > ${cutoff}`);
    return Number(result[0]?.count || 0);
  }

  // Burn Completion Report operations
  async createCompletionReport(report: InsertBurnCompletionReport): Promise<BurnCompletionReport> {
    const [newReport] = await db.insert(burnCompletionReports).values(report).returning();
    return newReport;
  }

  async getCompletionReport(id: string): Promise<BurnCompletionReport | undefined> {
    const [report] = await db.select().from(burnCompletionReports).where(eq(burnCompletionReports.id, id));
    return report;
  }

  async getCompletionReportByPermit(permitId: string): Promise<BurnCompletionReport | undefined> {
    const [report] = await db.select().from(burnCompletionReports).where(eq(burnCompletionReports.permitId, permitId));
    return report;
  }

  async getAllCompletionReports(filters?: { status?: string; limit?: number }): Promise<BurnCompletionReport[]> {
    let query = db.select().from(burnCompletionReports);
    
    if (filters?.status) {
      query = query.where(eq(burnCompletionReports.status, filters.status as any)) as any;
    }
    
    query = query.orderBy(desc(burnCompletionReports.createdAt)) as any;
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    return query;
  }

  async updateCompletionReport(id: string, updates: Partial<InsertBurnCompletionReport>): Promise<BurnCompletionReport | undefined> {
    const [updated] = await db
      .update(burnCompletionReports)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(burnCompletionReports.id, id))
      .returning();
    return updated;
  }

  async countCompletionReports(status?: string): Promise<number> {
    let query = db.select({ count: sql<number>`count(*)` }).from(burnCompletionReports);
    if (status) {
      query = query.where(eq(burnCompletionReports.status, status as any)) as any;
    }
    const result = await query;
    return Number(result[0]?.count || 0);
  }

  async countPendingReviews(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(burnCompletionReports)
      .where(eq(burnCompletionReports.status, "submitted"));
    return Number(result[0]?.count || 0);
  }
}

export const storage = new DatabaseStorage();
