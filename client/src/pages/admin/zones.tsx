import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin, Plus, Search, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Navigation } from "@/components/navigation";
import { ZoneCard, ZoneCardSkeleton } from "@/components/zone-card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import type { BurnZone } from "@shared/schema";

export default function AdminZonesPage() {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const queryClientInstance = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [updatingZoneId, setUpdatingZoneId] = useState<string | null>(null);

  const { data: zones, isLoading } = useQuery<BurnZone[]>({
    queryKey: ["/api/admin/zones"],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ zoneId, status }: { zoneId: string; status: "allowed" | "restricted" }) => {
      return apiRequest("PATCH", `/api/admin/zones/${zoneId}`, { status });
    },
    onSuccess: (_, variables) => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/admin/zones"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Zone Updated",
        description: `Zone status changed to ${variables.status}.`,
      });
      setUpdatingZoneId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update zone status.",
        variant: "destructive",
      });
      setUpdatingZoneId(null);
    },
  });

  const handleStatusToggle = (zoneId: string, newStatus: "allowed" | "restricted") => {
    setUpdatingZoneId(zoneId);
    updateStatusMutation.mutate({ zoneId, status: newStatus });
  };

  const filteredZones = zones?.filter((zone) => {
    const matchesSearch =
      zone.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      zone.county?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      zone.zipCodes?.some((zip) => zip.includes(searchTerm));
    
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">Zone Management</h1>
            <p className="text-muted-foreground">
              Configure burn zones and their restrictions
            </p>
          </div>
          
          <Link href="/admin/zones/new">
            <Button className="gap-2" data-testid="button-add-zone">
              <Plus className="h-4 w-4" />
              Add Zone
            </Button>
          </Link>
        </div>

        <div className="flex gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search zones by name, county, or zip..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-search-zones"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <ZoneCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredZones && filteredZones.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredZones.map((zone) => (
              <ZoneCard
                key={zone.id}
                zone={zone}
                onStatusToggle={handleStatusToggle}
                isUpdating={updatingZoneId === zone.id}
              />
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-12 text-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <MapPin className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">
                {zones?.length === 0 ? "No Zones Created" : "No Matching Zones"}
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                {zones?.length === 0
                  ? "Create your first burn zone to start managing permits in your jurisdiction."
                  : "No zones match your current search. Try adjusting your criteria."}
              </p>
              {zones?.length === 0 && (
                <Link href="/admin/zones/new">
                  <Button className="gap-2" data-testid="button-create-first-zone">
                    <Plus className="h-4 w-4" />
                    Create First Zone
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
