import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Navigation } from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle, XCircle, User, Shield } from "lucide-react";

const allRoutes = [
  { path: "/", name: "Check Status (Home)", type: "public" },
  { path: "/apply", name: "Apply for Permit", type: "public" },
  { path: "/my-permits", name: "My Permits", type: "public" },
  { path: "/docs", name: "Help & Documentation", type: "public" },
  { path: "/routes", name: "Routes Debug Page", type: "public" },
  { path: "/admin/dashboard", name: "Burn Admin Dashboard", type: "burn_admin" },
  { path: "/admin/permits", name: "Manage Permits", type: "burn_admin" },
  { path: "/admin/zones", name: "Manage Zones", type: "burn_admin" },
  { path: "/admin/compliance", name: "Compliance Tracking", type: "burn_admin" },
  { path: "/app-admin/dashboard", name: "App Admin Dashboard", type: "app_admin" },
  { path: "/app-admin/users", name: "User Management", type: "app_admin" },
  { path: "/app-admin/audit", name: "Audit Logs", type: "app_admin" },
];

export default function RoutesPage() {
  const { user, userRole, isAuthenticated, isLoading } = useAuth();

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "public":
        return <Badge variant="secondary">Public</Badge>;
      case "burn_admin":
        return <Badge className="bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20">Burn Admin</Badge>;
      case "app_admin":
        return <Badge className="bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20">App Admin</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  const canAccess = (routeType: string) => {
    if (routeType === "public") return true;
    if (routeType === "burn_admin" && (userRole === "burn_admin" || userRole === "app_admin")) return true;
    if (routeType === "app_admin" && userRole === "app_admin") return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">All Application Routes</h1>
          <p className="text-muted-foreground mb-8">
            Debug page showing all routes configured in this application
          </p>

          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Your Authentication Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : isAuthenticated ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span className="font-medium text-green-700 dark:text-green-400">Signed In</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Name:</span>{" "}
                      <span className="font-medium">{user?.firstName} {user?.lastName}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Email:</span>{" "}
                      <span className="font-medium">{user?.email}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">User ID:</span>{" "}
                      <span className="font-mono text-xs">{user?.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Role:</span>{" "}
                      <Badge className={
                        userRole === "app_admin" 
                          ? "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20"
                          : userRole === "burn_admin"
                          ? "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20"
                          : ""
                      }>
                        {userRole}
                      </Badge>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-red-500" />
                    <span className="font-medium text-red-700 dark:text-red-400">Not Signed In</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Admin navigation links will not appear until you sign in with an account that has admin privileges.
                  </p>
                  <a href="/api/login">
                    <Button data-testid="button-login-routes">Sign In</Button>
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                All Routes ({allRoutes.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {allRoutes.map((route) => {
                  const hasAccess = canAccess(route.type);
                  return (
                    <div 
                      key={route.path} 
                      className={`flex items-center justify-between p-3 rounded-md border ${
                        hasAccess ? "bg-card" : "bg-muted/50 opacity-60"
                      }`}
                      data-testid={`route-item-${route.path.replace(/\//g, "-")}`}
                    >
                      <div className="flex items-center gap-3">
                        {hasAccess ? (
                          <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        )}
                        <div>
                          <p className="font-medium">{route.name}</p>
                          <p className="text-sm text-muted-foreground font-mono">{route.path}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getTypeBadge(route.type)}
                        <Link href={route.path}>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            data-testid={`button-visit-${route.path.replace(/\//g, "-")}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 p-4 rounded-md bg-muted/50 text-sm">
                <p className="font-medium mb-2">Legend:</p>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>You can access this route</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-muted-foreground" />
                    <span>Requires higher privileges</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
