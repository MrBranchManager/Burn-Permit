# Burn Permit Management System

## Overview

A full-stack web application for managing burn permits in Idaho. The system allows public users to check burn status by location, apply for burn permits, and track their applications. Burn administrators can manage zones and approve/deny permits, while app administrators handle user management and system auditing.

The application follows a civic tech design philosophy prioritizing clarity, trustworthiness, and efficiency for mission-critical safety operations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful endpoints under `/api/*` prefix
- **Authentication**: Custom auth with email/password + OAuth (Google, GitHub)
- **Password Hashing**: bcryptjs with 12 rounds
- **Session Management**: PostgreSQL-backed sessions via connect-pg-simple

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit with `db:push` command

### Key Data Models
- **Users**: Core auth table with email/password and OAuth provider linking
- **AuthProviders**: Links OAuth accounts (Google, GitHub) to users
- **PasswordResetTokens**: Tracks password reset requests
- **UserRoles**: Role-based access (public, burn_admin, app_admin)
- **BurnZones**: Geographic areas with burn status and weather thresholds
- **BurnPermits**: Applications with status tracking and approval workflow
- **AuditLogs**: System activity tracking

### Role-Based Access Control
- **Public**: Check burn status, apply for permits, view own permits
- **Burn Admin**: Manage zones, approve/deny permits within jurisdiction
- **App Admin**: User management, audit logs, system configuration

### Project Structure
```
client/           # React frontend
  src/
    components/   # Reusable UI components
    pages/        # Route components (including login, signup, reset-password)
    hooks/        # Custom React hooks (use-auth.ts)
    lib/          # Utilities and query client
server/           # Express backend
  routes.ts       # API endpoints
  storage.ts      # Database operations
  db.ts           # Database connection
  auth/           # Custom auth implementation (email/password + OAuth)
shared/           # Shared code
  schema.ts       # Drizzle schema definitions
  models/         # Shared TypeScript models (auth.ts)
```

## External Dependencies

### Authentication
- **Custom Auth**: Email/password signup/login with bcrypt password hashing
- **OAuth Providers**: Google and GitHub OAuth support
- Sessions stored in PostgreSQL `sessions` table

### Database
- **PostgreSQL**: Primary data store (provisioned via Replit)
- Connection via `DATABASE_URL` environment variable

### Weather Data
- **Open-Meteo API**: Free weather API for real-time temperature, humidity, wind data
- **BigDataCloud API**: Free reverse geocoding for ZIP code detection from GPS coordinates

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key
- `GITHUB_CLIENT_ID`: GitHub OAuth client ID (optional, for GitHub login)
- `GITHUB_CLIENT_SECRET`: GitHub OAuth client secret (optional, for GitHub login)
- `GOOGLE_CLIENT_ID`: Google OAuth client ID (optional, for Google login)

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@tanstack/react-query`: Server state management
- `bcryptjs`: Password hashing
- `express-session` / `connect-pg-simple`: Session management
- `zod`: Runtime validation
- `date-fns`: Date formatting

### Auth Endpoints
- `GET /api/auth/csrf-token`: Get CSRF token for session
- `POST /api/auth/signup`: Create new account with email/password
- `POST /api/auth/login`: Sign in with email/password
- `POST /api/auth/logout`: End session
- `GET /api/auth/user`: Get current user with role
- `POST /api/auth/forgot-password`: Request password reset
- `POST /api/auth/reset-password`: Reset password with token
- `GET /api/auth/oauth/github`: Initiate GitHub OAuth flow
- `POST /api/auth/oauth/google`: (Disabled) Requires google-auth-library for JWT verification

### Admin User Management Endpoints (POC)
- `GET /api/app-admin/users/with-passwords`: Get all users with plaintext passwords (app_admin only)
- `POST /api/app-admin/users/create`: Create single user with auto-generated password
- `POST /api/app-admin/users/bulk-create`: Bulk create users from array of user data

**POC Password Features:**
- Passwords are generated using cryptographic randomness (crypto.randomBytes)
- 12-character passwords with guaranteed coverage: lowercase, uppercase, numbers, symbols
- Plaintext passwords stored in `plaintextPassword` column for testing purposes
- **WARNING**: Plaintext password storage is for POC/testing only - must be removed for production

### Security Features
- CSRF protection: All state-changing endpoints require X-CSRF-Token header
- Session cookies: SameSite=Lax, HttpOnly, Secure (in production)
- Password hashing: bcryptjs with 12 rounds
- Password reset tokens: 64-character random tokens, 1-hour expiry

## Demo Accounts

Pre-configured accounts for testing each user role:

| Role | Email | Password |
|------|-------|----------|
| Public | public@demo.com | PublicUser123! |
| Burn Admin | burnadmin@demo.com | BurnAdmin123! |
| App Admin | appadmin@demo.com | AppAdmin123! |

## Database Seeding

Seed scripts are available to populate the database with demo data:

```bash
# Seed all data (zones + users)
tsx server/seed-all.ts

# Seed only demo users
tsx server/seed-users.ts

# Seed only Idaho burn zones
tsx server/seed-idaho-zones.ts
```

The seed scripts are idempotent - they can be run multiple times safely.

## Developer Documentation

A comprehensive developer documentation page is available at `/developer-docs` which includes:
- System overview and architecture
- Authentication details and security features
- API reference for all endpoints
- Database schema documentation
- Setup and deployment instructions