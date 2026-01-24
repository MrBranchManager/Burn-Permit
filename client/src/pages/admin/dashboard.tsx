import { useQuery } from "@tanstack/react-query";
import { FileText, MapPin, AlertTriangle, Users, Clock, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/navigation";
import { StatsCard, StatsCardSkeleton } from "@/components/stats-card";
import { PermitCard, PermitCardSkeleton } from "@/components/permit-card";
import { ZoneCard, ZoneCardSkeleton } from "@/components/zone-card";
import { WeatherWidget } from "@/components/weather-widget";
import { useAuth } from "@/hooks/use-auth";
import type { BurnPermit, BurnZone, WeatherData } from "@shared/schema";

interface DashboardStats {
  activePermits: number;
  pendingReviews: number;
  restrictedZones: number;
  totalZones: number;
}

export default function AdminDashboard() {
  const { user, userRole } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: pendingPermits, isLoading: permitsLoading } = useQuery<BurnPermit[]>({
    queryKey: ["/api/admin/permits", { status: "pending", limit: 5 }],
  });

  const { data: zones, isLoading: zonesLoading } = useQuery<BurnZone[]>({
    queryKey: ["/api/admin/zones", { limit: 4 }],
  });

  const { data: weather } = useQuery<WeatherData>({
    queryKey: ["/api/weather/current"],
  });

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">Admin Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {user?.firstName || "Admin"}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <Link href="/admin/zones">
              <Button variant="outline" className="gap-2" data-testid="button-manage-zones-header">
                <MapPin className="h-4 w-4" />
                Manage Zones
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statsLoading ? (
            <>
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
            </>
          ) : (
            <>
              <StatsCard
                title="Active Permits"
                value={stats?.activePermits || 0}
                icon={FileText}
                description="Currently valid"
              />
              <StatsCard
                title="Pending Reviews"
                value={stats?.pendingReviews || 0}
                icon={Clock}
                description="Awaiting approval"
                className={stats?.pendingReviews && stats.pendingReviews > 0 ? "border-yellow-500/50" : ""}
              />
              <StatsCard
                title="Restricted Zones"
                value={stats?.restrictedZones || 0}
                icon={AlertTriangle}
                description={`of ${stats?.totalZones || 0} total`}
              />
              <StatsCard
                title="Total Zones"
                value={stats?.totalZones || 0}
                icon={MapPin}
                description="Managed areas"
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                <CardTitle className="text-lg">Pending Permit Reviews</CardTitle>
                <Link href="/admin/permits?status=pending">
                  <Button variant="ghost" size="sm" data-testid="button-view-all-pending">
                    View All
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {permitsLoading ? (
                  <div className="space-y-4">
                    <PermitCardSkeleton />
                    <PermitCardSkeleton />
                  </div>
                ) : pendingPermits && pendingPermits.length > 0 ? (
                  <div className="space-y-4">
                    {pendingPermits.slice(0, 3).map((permit) => (
                      <PermitCard key={permit.id} permit={permit} showActions={false} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                      <FileText className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">No pending permits to review</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                <CardTitle className="text-lg">Zone Status</CardTitle>
                <Link href="/admin/zones">
                  <Button variant="ghost" size="sm" data-testid="button-manage-zones">
                    Manage Zones
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {zonesLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ZoneCardSkeleton />
                    <ZoneCardSkeleton />
                  </div>
                ) : zones && zones.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {zones.slice(0, 4).map((zone) => (
                      <ZoneCard key={zone.id} zone={zone} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                      <MapPin className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">No zones configured yet</p>
                    <Link href="/admin/zones">
                      <Button variant="outline" size="sm" data-testid="button-create-first-zone">
                        Manage Zones
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Current Weather</CardTitle>
              </CardHeader>
              <CardContent>
                <WeatherWidget weather={weather} isLoading={!weather} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/admin/permits" className="block">
                  <Button variant="outline" className="w-full justify-start gap-2" data-testid="button-quick-review-permits">
                    <FileText className="h-4 w-4" />
                    Review Permits
                  </Button>
                </Link>
                <Link href="/admin/zones" className="block">
                  <Button variant="outline" className="w-full justify-start gap-2" data-testid="button-quick-manage-zones">
                    <MapPin className="h-4 w-4" />
                    Manage Zones
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  Weather Alerts
                </CardTitle>
              </CardHeader>
              <CardContent>
                {weather?.fireDanger === "high" || weather?.fireDanger === "extreme" ? (
                  <div className="p-3 rounded-md bg-red-500/10 border border-red-500/20">
                    <p className="text-sm text-red-700 dark:text-red-400">
                      <strong>Fire Danger: {weather.fireDanger.toUpperCase()}</strong>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Consider restricting burn permits in affected zones.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No active weather alerts
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
