import { useQuery } from "@tanstack/react-query";
import { Users, Shield, FileText, Activity, Settings, MapPin } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Navigation } from "@/components/navigation";
import { StatsCard, StatsCardSkeleton } from "@/components/stats-card";
import { useAuth } from "@/hooks/use-auth";

interface AppAdminStats {
  totalUsers: number;
  burnAdmins: number;
  appAdmins: number;
  totalZones: number;
  totalPermits: number;
  recentAuditLogs: number;
}

export default function AppAdminDashboard() {
  const { user } = useAuth();

  const { data: stats, isLoading } = useQuery<AppAdminStats>({
    queryKey: ["/api/app-admin/stats"],
  });

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole="app_admin" />
      
      <main className="container px-4 md:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">System Administration</h1>
            <p className="text-muted-foreground">
              Welcome back, {user?.firstName || "Admin"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {isLoading ? (
            <>
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
            </>
          ) : (
            <>
              <StatsCard
                title="Total Users"
                value={stats?.totalUsers || 0}
                icon={Users}
                description="Registered accounts"
              />
              <StatsCard
                title="Burn Admins"
                value={stats?.burnAdmins || 0}
                icon={Shield}
                description="Zone administrators"
              />
              <StatsCard
                title="App Admins"
                value={stats?.appAdmins || 0}
                icon={Settings}
                description="System administrators"
              />
              <StatsCard
                title="Total Zones"
                value={stats?.totalZones || 0}
                icon={MapPin}
                description="Managed areas"
              />
              <StatsCard
                title="Total Permits"
                value={stats?.totalPermits || 0}
                icon={FileText}
                description="All time"
              />
              <StatsCard
                title="Audit Logs"
                value={stats?.recentAuditLogs || 0}
                icon={Activity}
                description="Last 30 days"
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                User Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Manage user accounts, assign roles, and configure permissions.
              </p>
              <Link href="/app-admin/users">
                <Button variant="outline" className="w-full" data-testid="button-manage-users">
                  Manage Users
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Audit Logs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                View system activity, user actions, and administrative changes.
              </p>
              <Link href="/app-admin/audit">
                <Button variant="outline" className="w-full" data-testid="button-view-audit">
                  View Audit Logs
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                System Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Configure application settings and default behaviors.
              </p>
              <Button variant="outline" className="w-full" disabled>
                Coming Soon
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
