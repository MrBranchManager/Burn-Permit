import type { Express } from "express";
import { authStorage } from "./storage";
import { isAuthenticated } from "./replitAuth";
import { storage } from "../../storage";

// Register auth-specific routes
export function registerAuthRoutes(app: Express): void {
  // Get current authenticated user with role
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await authStorage.getUser(userId);
      const userRole = await storage.getUserRole(userId);
      
      // Log for debugging auth issues
      console.log(`[AUTH] User login: id=${userId}, email=${user?.email}, dbRole=${userRole?.role || 'NOT_FOUND'}`);
      
      res.json({
        ...user,
        role: userRole?.role || "public"
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
}
