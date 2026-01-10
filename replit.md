# Burn Permit Management System

## Overview

A full-stack web application for managing burn permits in California. The system allows public users to check burn status by location, apply for burn permits, and track their applications. Burn administrators can manage zones and approve/deny permits, while app administrators handle user management and system auditing.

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
- **Authentication**: Replit Auth with OpenID Connect (Passport.js strategy)
- **Session Management**: PostgreSQL-backed sessions via connect-pg-simple

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit with `db:push` command

### Key Data Models
- **Users**: Core auth table managed by Replit Auth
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
    pages/        # Route components
    hooks/        # Custom React hooks
    lib/          # Utilities and query client
server/           # Express backend
  routes.ts       # API endpoints
  storage.ts      # Database operations
  db.ts           # Database connection
  replit_integrations/auth/  # Auth implementation
shared/           # Shared code
  schema.ts       # Drizzle schema definitions
  models/         # Shared TypeScript models
```

## External Dependencies

### Authentication
- **Replit Auth**: OpenID Connect integration for user authentication
- Sessions stored in PostgreSQL `sessions` table

### Database
- **PostgreSQL**: Primary data store (provisioned via Replit)
- Connection via `DATABASE_URL` environment variable

### Weather Data
- Currently using mock weather data for MVP
- Designed for integration with OpenWeatherMap or NOAA API

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key
- `ISSUER_URL`: Replit OIDC issuer (defaults to https://replit.com/oidc)
- `REPL_ID`: Replit application identifier

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@tanstack/react-query`: Server state management
- `passport` / `openid-client`: Authentication
- `express-session` / `connect-pg-simple`: Session management
- `zod`: Runtime validation
- `date-fns`: Date formatting