import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Code, 
  Database, 
  Key, 
  Lock, 
  Users, 
  Shield, 
  Server, 
  FileCode,
  Flame,
  Terminal
} from "lucide-react";

export default function DeveloperDocsPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4 max-w-5xl">
        <div className="flex flex-wrap items-center gap-3 mb-8" data-testid="section-header">
          <div className="p-3 bg-primary/10 rounded-full">
            <Flame className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold" data-testid="text-page-title">Developer Documentation</h1>
            <p className="text-muted-foreground" data-testid="text-page-subtitle">Idaho Burn Permit Management System</p>
          </div>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5" data-testid="tabs-docs">
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="auth" data-testid="tab-auth">Authentication</TabsTrigger>
            <TabsTrigger value="api" data-testid="tab-api">API Reference</TabsTrigger>
            <TabsTrigger value="database" data-testid="tab-database">Database</TabsTrigger>
            <TabsTrigger value="setup" data-testid="tab-setup">Setup</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6" data-testid="content-overview">
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2" data-testid="text-system-overview">
                  <FileCode className="h-5 w-5" />
                  System Overview
                </CardTitle>
                <CardDescription data-testid="text-system-description">
                  Full-stack web application for managing burn permits in Idaho
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2" data-testid="section-frontend-stack">
                    <h4 className="font-semibold" data-testid="text-frontend-stack">Frontend Stack</h4>
                    <ul className="text-sm text-muted-foreground space-y-1" data-testid="list-frontend-stack">
                      <li data-testid="list-frontend-stack-0">React 18 with TypeScript</li>
                      <li data-testid="list-frontend-stack-1">Wouter for routing</li>
                      <li data-testid="list-frontend-stack-2">TanStack React Query for state</li>
                      <li data-testid="list-frontend-stack-3">shadcn/ui + Radix UI components</li>
                      <li data-testid="list-frontend-stack-4">Tailwind CSS for styling</li>
                      <li data-testid="list-frontend-stack-5">Vite for build tooling</li>
                    </ul>
                  </div>
                  <div className="space-y-2" data-testid="section-backend-stack">
                    <h4 className="font-semibold" data-testid="text-backend-stack">Backend Stack</h4>
                    <ul className="text-sm text-muted-foreground space-y-1" data-testid="list-backend-stack">
                      <li data-testid="list-backend-stack-0">Node.js with Express</li>
                      <li data-testid="list-backend-stack-1">TypeScript (ESM modules)</li>
                      <li data-testid="list-backend-stack-2">PostgreSQL database</li>
                      <li data-testid="list-backend-stack-3">Drizzle ORM</li>
                      <li data-testid="list-backend-stack-4">Session-based auth with CSRF protection</li>
                    </ul>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <h4 className="font-semibold flex flex-wrap items-center gap-2" data-testid="text-user-personas">
                    <Users className="h-4 w-4" />
                    User Personas
                  </h4>
                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="p-3 border rounded-md" data-testid="card-persona-public">
                      <Badge variant="secondary" className="mb-2">Public</Badge>
                      <p className="text-sm text-muted-foreground" data-testid="text-persona-public-description">
                        Check burn status, apply for permits, view own permits
                      </p>
                    </div>
                    <div className="p-3 border rounded-md" data-testid="card-persona-burnadmin">
                      <Badge variant="default" className="mb-2">Burn Admin</Badge>
                      <p className="text-sm text-muted-foreground" data-testid="text-persona-burnadmin-description">
                        Manage zones, approve/deny permits within jurisdiction
                      </p>
                    </div>
                    <div className="p-3 border rounded-md" data-testid="card-persona-appadmin">
                      <Badge variant="destructive" className="mb-2">App Admin</Badge>
                      <p className="text-sm text-muted-foreground" data-testid="text-persona-appadmin-description">
                        User management, audit logs, system configuration
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2" data-testid="text-demo-accounts">
                  <Terminal className="h-5 w-5" />
                  Demo Accounts
                </CardTitle>
                <CardDescription data-testid="text-demo-accounts-description">
                  Pre-configured accounts for testing each user role
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" data-testid="table-demo-accounts">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 font-medium" data-testid="th-demo-role">Role</th>
                        <th className="text-left py-2 font-medium" data-testid="th-demo-email">Email</th>
                        <th className="text-left py-2 font-medium" data-testid="th-demo-password">Password</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b" data-testid="row-demo-account-public">
                        <td className="py-2"><Badge variant="secondary">Public</Badge></td>
                        <td className="py-2 font-mono text-xs" data-testid="text-email-public">public@demo.com</td>
                        <td className="py-2 font-mono text-xs" data-testid="text-password-public">PublicUser123!</td>
                      </tr>
                      <tr className="border-b" data-testid="row-demo-account-burnadmin">
                        <td className="py-2"><Badge variant="default">Burn Admin</Badge></td>
                        <td className="py-2 font-mono text-xs" data-testid="text-email-burnadmin">burnadmin@demo.com</td>
                        <td className="py-2 font-mono text-xs" data-testid="text-password-burnadmin">BurnAdmin123!</td>
                      </tr>
                      <tr data-testid="row-demo-account-appadmin">
                        <td className="py-2"><Badge variant="destructive">App Admin</Badge></td>
                        <td className="py-2 font-mono text-xs" data-testid="text-email-appadmin">appadmin@demo.com</td>
                        <td className="py-2 font-mono text-xs" data-testid="text-password-appadmin">AppAdmin123!</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="auth" className="space-y-6" data-testid="content-auth">
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2" data-testid="text-auth-system">
                  <Lock className="h-5 w-5" />
                  Authentication System
                </CardTitle>
                <CardDescription data-testid="text-auth-description">
                  Custom authentication with email/password and OAuth support
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2" data-testid="section-supported-methods">
                  <h4 className="font-semibold" data-testid="text-supported-methods">Supported Methods</h4>
                  <ul className="text-sm text-muted-foreground space-y-1" data-testid="list-supported-methods">
                    <li data-testid="list-methods-0">Email/password with bcrypt hashing (12 rounds)</li>
                    <li data-testid="list-methods-1">GitHub OAuth (requires client ID/secret)</li>
                    <li data-testid="list-methods-2">Google OAuth (disabled pending JWT verification)</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-2" data-testid="section-security-features">
                  <h4 className="font-semibold flex flex-wrap items-center gap-2" data-testid="text-security-features">
                    <Shield className="h-4 w-4" />
                    Security Features
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1" data-testid="list-security-features">
                    <li data-testid="list-security-0">CSRF token protection on all state-changing endpoints</li>
                    <li data-testid="list-security-1">Session cookies with SameSite=Lax, HttpOnly, Secure (production)</li>
                    <li data-testid="list-security-2">Password reset tokens: 64-char random, 1-hour expiry</li>
                    <li data-testid="list-security-3">Timing-safe token comparison to prevent timing attacks</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-2" data-testid="section-csrf-flow">
                  <h4 className="font-semibold" data-testid="text-csrf-protection-flow">CSRF Protection Flow</h4>
                  <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside" data-testid="list-csrf-flow">
                    <li data-testid="list-csrf-0">Frontend fetches CSRF token via GET /api/auth/csrf-token</li>
                    <li data-testid="list-csrf-1">Token stored in memory (per-session)</li>
                    <li data-testid="list-csrf-2">All POST/PUT/DELETE requests include X-CSRF-Token header</li>
                    <li data-testid="list-csrf-3">Backend validates token before processing request</li>
                  </ol>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2" data-testid="text-env-variables">
                  <Key className="h-5 w-5" />
                  Environment Variables
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" data-testid="table-env-variables">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 font-medium" data-testid="th-env-variable">Variable</th>
                        <th className="text-left py-2 font-medium" data-testid="th-env-required">Required</th>
                        <th className="text-left py-2 font-medium" data-testid="th-env-description">Description</th>
                      </tr>
                    </thead>
                    <tbody className="text-muted-foreground">
                      <tr className="border-b" data-testid="row-env-database-url">
                        <td className="py-2 font-mono text-xs" data-testid="text-env-name-database-url">DATABASE_URL</td>
                        <td className="py-2"><Badge variant="destructive">Required</Badge></td>
                        <td className="py-2" data-testid="text-env-desc-database-url">PostgreSQL connection string</td>
                      </tr>
                      <tr className="border-b" data-testid="row-env-session-secret">
                        <td className="py-2 font-mono text-xs" data-testid="text-env-name-session-secret">SESSION_SECRET</td>
                        <td className="py-2"><Badge variant="destructive">Required</Badge></td>
                        <td className="py-2" data-testid="text-env-desc-session-secret">Session encryption key</td>
                      </tr>
                      <tr className="border-b" data-testid="row-env-github-client-id">
                        <td className="py-2 font-mono text-xs" data-testid="text-env-name-github-client-id">GITHUB_CLIENT_ID</td>
                        <td className="py-2"><Badge variant="secondary">Optional</Badge></td>
                        <td className="py-2" data-testid="text-env-desc-github-client-id">GitHub OAuth client ID</td>
                      </tr>
                      <tr className="border-b" data-testid="row-env-github-client-secret">
                        <td className="py-2 font-mono text-xs" data-testid="text-env-name-github-client-secret">GITHUB_CLIENT_SECRET</td>
                        <td className="py-2"><Badge variant="secondary">Optional</Badge></td>
                        <td className="py-2" data-testid="text-env-desc-github-client-secret">GitHub OAuth client secret</td>
                      </tr>
                      <tr data-testid="row-env-google-client-id">
                        <td className="py-2 font-mono text-xs" data-testid="text-env-name-google-client-id">GOOGLE_CLIENT_ID</td>
                        <td className="py-2"><Badge variant="secondary">Optional</Badge></td>
                        <td className="py-2" data-testid="text-env-desc-google-client-id">Google OAuth client ID (requires additional setup)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="api" className="space-y-6" data-testid="content-api">
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2" data-testid="text-auth-endpoints">
                  <Server className="h-5 w-5" />
                  Auth Endpoints
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-4">
                    <EndpointDoc
                      method="GET"
                      path="/api/auth/csrf-token"
                      description="Get CSRF token for current session"
                      response={{ csrfToken: "string" }}
                    />
                    <EndpointDoc
                      method="POST"
                      path="/api/auth/signup"
                      description="Create new account with email/password"
                      body={{ email: "string", password: "string", firstName: "string?", lastName: "string?" }}
                      headers={["X-CSRF-Token: required"]}
                    />
                    <EndpointDoc
                      method="POST"
                      path="/api/auth/login"
                      description="Sign in with email/password"
                      body={{ email: "string", password: "string" }}
                      headers={["X-CSRF-Token: required"]}
                    />
                    <EndpointDoc
                      method="POST"
                      path="/api/auth/logout"
                      description="End current session"
                      headers={["X-CSRF-Token: required"]}
                    />
                    <EndpointDoc
                      method="GET"
                      path="/api/auth/user"
                      description="Get current authenticated user with role"
                      response={{ id: "string", email: "string", firstName: "string", lastName: "string", role: "public|burn_admin|app_admin" }}
                    />
                    <EndpointDoc
                      method="POST"
                      path="/api/auth/forgot-password"
                      description="Request password reset email"
                      body={{ email: "string" }}
                      headers={["X-CSRF-Token: required"]}
                    />
                    <EndpointDoc
                      method="POST"
                      path="/api/auth/reset-password"
                      description="Reset password with token"
                      body={{ token: "string", password: "string" }}
                      headers={["X-CSRF-Token: required"]}
                    />
                    <EndpointDoc
                      method="GET"
                      path="/api/auth/oauth/github"
                      description="Initiate GitHub OAuth flow (redirects to GitHub)"
                    />
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle data-testid="text-app-endpoints">Application Endpoints</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-4">
                    <EndpointDoc
                      method="GET"
                      path="/api/burn-status"
                      description="Check burn status for a location"
                      query={{ lat: "number", lon: "number", zipCode: "string?" }}
                    />
                    <EndpointDoc
                      method="GET"
                      path="/api/zones"
                      description="List all burn zones"
                    />
                    <EndpointDoc
                      method="GET"
                      path="/api/permits"
                      description="List permits (filtered by user role)"
                    />
                    <EndpointDoc
                      method="POST"
                      path="/api/permits"
                      description="Submit new permit application"
                      headers={["X-CSRF-Token: required"]}
                    />
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="database" className="space-y-6" data-testid="content-database">
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2" data-testid="text-database-schema">
                  <Database className="h-5 w-5" />
                  Database Schema
                </CardTitle>
                <CardDescription data-testid="text-database-description">
                  PostgreSQL with Drizzle ORM
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2" data-testid="section-core-tables">
                  <h4 className="font-semibold" data-testid="text-core-tables">Core Tables</h4>
                  <div className="grid gap-3 md:grid-cols-2">
                    <TableDoc
                      name="users"
                      description="User accounts with auth credentials"
                      columns={["id (uuid)", "email (unique)", "password_hash", "first_name", "last_name", "email_verified"]}
                    />
                    <TableDoc
                      name="user_roles"
                      description="Role assignments for users"
                      columns={["id (uuid)", "user_id", "role (public|burn_admin|app_admin)", "jurisdiction_id"]}
                    />
                    <TableDoc
                      name="auth_providers"
                      description="OAuth provider links"
                      columns={["id (uuid)", "user_id", "provider", "provider_account_id"]}
                    />
                    <TableDoc
                      name="sessions"
                      description="Active user sessions"
                      columns={["sid (pk)", "sess (jsonb)", "expire"]}
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-2" data-testid="section-app-tables">
                  <h4 className="font-semibold" data-testid="text-app-tables">Application Tables</h4>
                  <div className="grid gap-3 md:grid-cols-2">
                    <TableDoc
                      name="burn_zones"
                      description="Geographic burn zones with thresholds"
                      columns={["id", "name", "county", "state", "zip_codes[]", "status", "weather thresholds"]}
                    />
                    <TableDoc
                      name="burn_permits"
                      description="Permit applications and status"
                      columns={["id", "permit_number", "applicant_id", "zone_id", "status", "property details", "burn details"]}
                    />
                    <TableDoc
                      name="burn_completion_reports"
                      description="Post-burn compliance reports"
                      columns={["id", "permit_id", "actual_burn_date", "weather_conditions", "compliance_score"]}
                    />
                    <TableDoc
                      name="audit_logs"
                      description="System activity tracking"
                      columns={["id", "user_id", "action", "entity_type", "entity_id", "details"]}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="setup" className="space-y-6" data-testid="content-setup">
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2" data-testid="text-dev-setup">
                  <Terminal className="h-5 w-5" />
                  Development Setup
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2" data-testid="section-commands">
                  <h4 className="font-semibold" data-testid="text-commands">Commands</h4>
                  <div className="bg-muted p-4 rounded-md font-mono text-sm space-y-2" data-testid="code-commands">
                    <div><span className="text-muted-foreground"># Start development server</span></div>
                    <div>npm run dev</div>
                    <div className="pt-2"><span className="text-muted-foreground"># Push schema changes to database</span></div>
                    <div>npm run db:push</div>
                    <div className="pt-2"><span className="text-muted-foreground"># Seed database with demo data</span></div>
                    <div>tsx server/seed-all.ts</div>
                    <div className="pt-2"><span className="text-muted-foreground"># Type checking</span></div>
                    <div>npm run check</div>
                    <div className="pt-2"><span className="text-muted-foreground"># Production build</span></div>
                    <div>npm run build</div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2" data-testid="section-project-structure">
                  <h4 className="font-semibold" data-testid="text-project-structure">Project Structure</h4>
                  <div className="bg-muted p-4 rounded-md font-mono text-sm" data-testid="code-project-structure">
                    <pre className="whitespace-pre-wrap">{`client/           # React frontend
  src/
    components/   # Reusable UI components
    pages/        # Route components
    hooks/        # Custom React hooks
    lib/          # Utilities and query client

server/           # Express backend
  auth/           # Custom auth implementation
  routes.ts       # API endpoints
  storage.ts      # Database operations
  db.ts           # Database connection
  seed-*.ts       # Database seed scripts

shared/           # Shared code
  schema.ts       # Drizzle schema definitions
  models/         # Shared TypeScript models`}</pre>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2" data-testid="section-deployment">
                  <h4 className="font-semibold" data-testid="text-deployment">Deployment</h4>
                  <p className="text-sm text-muted-foreground" data-testid="text-deployment-info">
                    The application is designed for deployment on Replit. Use the "Publish" feature 
                    to deploy. The production build is created automatically during deployment.
                  </p>
                  <p className="text-sm text-muted-foreground" data-testid="text-deployment-note">
                    Before publishing, ensure all environment variables are set in the Secrets tab.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function EndpointDoc({ 
  method, 
  path, 
  description, 
  body, 
  query, 
  headers,
  response 
}: { 
  method: string;
  path: string;
  description: string;
  body?: Record<string, string>;
  query?: Record<string, string>;
  headers?: string[];
  response?: Record<string, string>;
}) {
  const methodColors: Record<string, string> = {
    GET: "bg-green-500/10 text-green-600 dark:text-green-400",
    POST: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    PUT: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
    DELETE: "bg-red-500/10 text-red-600 dark:text-red-400",
  };

  const pathId = path.replace(/\//g, '-').replace(/^-/, '');
  return (
    <div className="border rounded-md p-3 space-y-2" data-testid={`endpoint-${pathId}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge className={methodColors[method] || ""} variant="secondary" data-testid={`badge-method-${method.toLowerCase()}`}>
          {method}
        </Badge>
        <code className="text-sm font-mono" data-testid={`text-path-${pathId}`}>{path}</code>
      </div>
      <p className="text-sm text-muted-foreground" data-testid={`text-desc-${pathId}`}>{description}</p>
      {headers && (
        <div className="text-xs" data-testid={`info-headers-${pathId}`}>
          <span className="text-muted-foreground">Headers: </span>
          <span className="font-mono" data-testid={`text-headers-${pathId}`}>{headers.join(", ")}</span>
        </div>
      )}
      {body && (
        <div className="text-xs" data-testid={`info-body-${pathId}`}>
          <span className="text-muted-foreground">Body: </span>
          <code data-testid={`text-body-${pathId}`}>{JSON.stringify(body)}</code>
        </div>
      )}
      {query && (
        <div className="text-xs" data-testid={`info-query-${pathId}`}>
          <span className="text-muted-foreground">Query: </span>
          <code data-testid={`text-query-${pathId}`}>{JSON.stringify(query)}</code>
        </div>
      )}
      {response && (
        <div className="text-xs" data-testid={`info-response-${pathId}`}>
          <span className="text-muted-foreground">Response: </span>
          <code data-testid={`text-response-${pathId}`}>{JSON.stringify(response)}</code>
        </div>
      )}
    </div>
  );
}

function TableDoc({ 
  name, 
  description, 
  columns 
}: { 
  name: string;
  description: string;
  columns: string[];
}) {
  return (
    <div className="border rounded-md p-3 space-y-2" data-testid={`table-schema-${name}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Database className="h-4 w-4 text-muted-foreground" />
        <code className="text-sm font-semibold" data-testid={`text-table-name-${name}`}>{name}</code>
      </div>
      <p className="text-xs text-muted-foreground" data-testid={`text-table-desc-${name}`}>{description}</p>
      <div className="text-xs" data-testid={`list-table-columns-${name}`}>
        {columns.map((col, i) => (
          <div key={i} className="font-mono text-muted-foreground" data-testid={`text-column-${name}-${i}`}>• {col}</div>
        ))}
      </div>
    </div>
  );
}
