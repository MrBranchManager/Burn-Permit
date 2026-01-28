import bcrypt from "bcryptjs";
import session from "express-session";
import connectPg from "connect-pg-simple";
import type { Express, RequestHandler, Request, Response } from "express";
import { db } from "../db";
import { users, authProviders, passwordResetTokens } from "@shared/models/auth";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

const SALT_ROUNDS = 12;

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: sessionTtl,
    },
  });
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// CSRF token generation and validation
function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function getCsrfToken(session: any): string {
  if (!session.csrfToken) {
    session.csrfToken = generateCsrfToken();
  }
  return session.csrfToken;
}

function validateCsrfToken(session: any, token: string | undefined): boolean {
  if (!session.csrfToken || !token) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(session.csrfToken),
    Buffer.from(token)
  );
}

export async function setupCustomAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  
  // CSRF token endpoint - returns a token for the current session
  app.get("/api/auth/csrf-token", (req: Request, res: Response) => {
    const token = getCsrfToken(req.session);
    res.json({ csrfToken: token });
  });

  // CSRF validation middleware for state-changing requests
  const csrfProtection = (req: Request, res: Response, next: () => void) => {
    const token = req.headers["x-csrf-token"] as string | undefined;
    if (!validateCsrfToken(req.session, token)) {
      console.log(`[AUTH] CSRF validation failed for ${req.path}`);
      return res.status(403).json({ message: "Invalid CSRF token" });
    }
    next();
  };

  // Email/Password Signup
  app.post("/api/auth/signup", csrfProtection, async (req: Request, res: Response) => {
    try {
      const { email, password, firstName, lastName } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      if (password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }

      // Check if user exists
      const existingUser = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existingUser.length > 0) {
        return res.status(400).json({ message: "An account with this email already exists" });
      }

      // Hash password and create user
      const passwordHash = await hashPassword(password);
      const [newUser] = await db
        .insert(users)
        .values({
          email,
          passwordHash,
          firstName: firstName || null,
          lastName: lastName || null,
          emailVerified: false,
        })
        .returning();

      // Set session
      (req.session as any).userId = newUser.id;
      (req.session as any).user = {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
      };

      console.log(`[AUTH] New user signup: ${email}`);

      res.json({
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
      });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // Email/Password Login
  app.post("/api/auth/login", csrfProtection, async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      // Find user
      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Check if user has a password (might be OAuth-only account)
      if (!user.passwordHash) {
        return res.status(401).json({ 
          message: "This account uses social login. Please sign in with Google or GitHub." 
        });
      }

      // Verify password
      const isValid = await verifyPassword(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Set session
      (req.session as any).userId = user.id;
      (req.session as any).user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      };

      console.log(`[AUTH] User login: ${email}`);

      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Logout
  app.post("/api/auth/logout", csrfProtection, (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      res.clearCookie("connect.sid");
      res.json({ message: "Logged out successfully" });
    });
  });


  // Request password reset
  app.post("/api/auth/forgot-password", csrfProtection, async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      
      // Always return success to prevent email enumeration
      if (!user) {
        console.log(`[AUTH] Password reset requested for non-existent email: ${email}`);
        return res.json({ message: "If an account exists with this email, a reset link has been sent." });
      }

      // Generate token
      const token = generateToken();
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await db.insert(passwordResetTokens).values({
        userId: user.id,
        token,
        expiresAt,
      });

      // In a real app, you would send an email here
      // For now, log the reset link
      console.log(`[AUTH] Password reset token for ${email}: ${token}`);
      console.log(`[AUTH] Reset link: /reset-password?token=${token}`);

      res.json({ message: "If an account exists with this email, a reset link has been sent." });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "Failed to process request" });
    }
  });

  // Reset password with token
  app.post("/api/auth/reset-password", csrfProtection, async (req: Request, res: Response) => {
    try {
      const { token, password } = req.body;

      if (!token || !password) {
        return res.status(400).json({ message: "Token and password are required" });
      }

      if (password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }

      // Find valid token
      const [resetToken] = await db
        .select()
        .from(passwordResetTokens)
        .where(and(
          eq(passwordResetTokens.token, token),
          eq(passwordResetTokens.used, false)
        ))
        .limit(1);

      if (!resetToken) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.status(400).json({ message: "Reset token has expired" });
      }

      // Update password
      const passwordHash = await hashPassword(password);
      await db
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, resetToken.userId));

      // Mark token as used
      await db
        .update(passwordResetTokens)
        .set({ used: true })
        .where(eq(passwordResetTokens.id, resetToken.id));

      console.log(`[AUTH] Password reset successful for user: ${resetToken.userId}`);

      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Google OAuth callback handler - DISABLED until proper JWT verification is implemented
  // To enable Google OAuth:
  // 1. Install google-auth-library package
  // 2. Verify the ID token using Google's OAuth2Client.verifyIdToken()
  // 3. Set GOOGLE_CLIENT_ID environment variable
  app.post("/api/auth/oauth/google", async (req: Request, res: Response) => {
    // Google OAuth is disabled for security - tokens must be verified with Google's public keys
    return res.status(501).json({ 
      message: "Google OAuth is not yet configured. Please use email/password or GitHub login." 
    });
    
    /* Placeholder for future implementation with proper verification:
    try {
      const { credential } = req.body;
      
      if (!credential) {
        return res.status(400).json({ message: "Google credential is required" });
      }

      // TODO: Verify token using google-auth-library
      // const ticket = await client.verifyIdToken({
      //   idToken: credential,
      //   audience: process.env.GOOGLE_CLIENT_ID
      // });
      // const payload = ticket.getPayload();

      const payload = JSON.parse(
        Buffer.from(credential.split(".")[1], "base64").toString()
      );

      const { sub: googleId, email, given_name, family_name, picture } = payload;

      // Check if OAuth account exists
      const [existingProvider] = await db
        .select()
        .from(authProviders)
        .where(and(
          eq(authProviders.provider, "google"),
          eq(authProviders.providerAccountId, googleId)
        ))
        .limit(1);

      let userId: string;

      if (existingProvider) {
        // User already linked this Google account
        userId = existingProvider.userId;
      } else {
        // Check if email exists
        const [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (existingUser) {
          // Link Google to existing account
          userId = existingUser.id;
          await db.insert(authProviders).values({
            userId,
            provider: "google",
            providerAccountId: googleId,
          });
        } else {
          // Create new user
          const [newUser] = await db
            .insert(users)
            .values({
              email,
              firstName: given_name,
              lastName: family_name,
              profileImageUrl: picture,
              emailVerified: true,
            })
            .returning();

          userId = newUser.id;

          await db.insert(authProviders).values({
            userId,
            provider: "google",
            providerAccountId: googleId,
          });
        }
      }

      // Get user data
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

      // Set session
      (req.session as any).userId = user.id;
      (req.session as any).user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      };

      console.log(`[AUTH] Google OAuth login: ${email}`);

      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
      });
    } catch (error) {
      console.error("Google OAuth error:", error);
      res.status(500).json({ message: "Google authentication failed" });
    }
    */
  });

  // GitHub OAuth - redirect to GitHub
  app.get("/api/auth/oauth/github", (req: Request, res: Response) => {
    const clientId = process.env.GITHUB_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({ message: "GitHub OAuth not configured" });
    }

    const redirectUri = `${req.protocol}://${req.get("host")}/api/auth/oauth/github/callback`;
    const scope = "user:email";
    
    const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scope}`;
    
    res.redirect(githubAuthUrl);
  });

  // GitHub OAuth callback
  app.get("/api/auth/oauth/github/callback", async (req: Request, res: Response) => {
    try {
      const { code } = req.query;
      
      if (!code) {
        return res.redirect("/login?error=github_auth_failed");
      }

      const clientId = process.env.GITHUB_CLIENT_ID;
      const clientSecret = process.env.GITHUB_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        return res.redirect("/login?error=github_not_configured");
      }

      // Exchange code for access token
      const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
        }),
      });

      const tokenData = await tokenResponse.json() as { access_token?: string; error?: string };
      
      if (!tokenData.access_token) {
        console.error("GitHub token error:", tokenData);
        return res.redirect("/login?error=github_auth_failed");
      }

      // Get user info
      const userResponse = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: "application/json",
        },
      });

      const githubUser = await userResponse.json() as {
        id: number;
        login: string;
        name: string | null;
        email: string | null;
        avatar_url: string;
      };

      // Get primary email if not public
      let email = githubUser.email;
      if (!email) {
        const emailsResponse = await fetch("https://api.github.com/user/emails", {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            Accept: "application/json",
          },
        });
        const emails = await emailsResponse.json() as Array<{ email: string; primary: boolean; verified: boolean }>;
        const primaryEmail = emails.find((e) => e.primary && e.verified);
        email = primaryEmail?.email || emails[0]?.email;
      }

      if (!email) {
        return res.redirect("/login?error=github_no_email");
      }

      const githubId = String(githubUser.id);

      // Check if OAuth account exists
      const [existingProvider] = await db
        .select()
        .from(authProviders)
        .where(and(
          eq(authProviders.provider, "github"),
          eq(authProviders.providerAccountId, githubId)
        ))
        .limit(1);

      let userId: string;

      if (existingProvider) {
        userId = existingProvider.userId;
      } else {
        // Check if email exists
        const [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (existingUser) {
          userId = existingUser.id;
          await db.insert(authProviders).values({
            userId,
            provider: "github",
            providerAccountId: githubId,
            accessToken: tokenData.access_token,
          });
        } else {
          // Parse name
          const nameParts = (githubUser.name || githubUser.login).split(" ");
          const firstName = nameParts[0];
          const lastName = nameParts.slice(1).join(" ") || null;

          const [newUser] = await db
            .insert(users)
            .values({
              email,
              firstName,
              lastName,
              profileImageUrl: githubUser.avatar_url,
              emailVerified: true,
            })
            .returning();

          userId = newUser.id;

          await db.insert(authProviders).values({
            userId,
            provider: "github",
            providerAccountId: githubId,
            accessToken: tokenData.access_token,
          });
        }
      }

      // Get user data
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

      // Set session
      (req.session as any).userId = user.id;
      (req.session as any).user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      };

      console.log(`[AUTH] GitHub OAuth login: ${email}`);

      res.redirect("/");
    } catch (error) {
      console.error("GitHub OAuth error:", error);
      res.redirect("/login?error=github_auth_failed");
    }
  });
}

// Middleware to check if user is authenticated
export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const userId = (req.session as any)?.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    (req as any).user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(401).json({ message: "Unauthorized" });
  }
};
