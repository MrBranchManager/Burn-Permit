import { useQuery } from "@tanstack/react-query";
import { FileText, Plus, Search, Filter } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Navigation } from "@/components/navigation";
import { PermitCard, PermitCardSkeleton } from "@/components/permit-card";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import type { BurnPermit } from "@shared/schema";
import { useState, useEffect } from "react";

export default function MyPermitsPage() {
  const { isAuthenticated, isLoading: authLoading, userRole } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to view your permits.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 1000);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: permits, isLoading } = useQuery<BurnPermit[]>({
    queryKey: ["/api/permits/my"],
    enabled: isAuthenticated,
  });

  const filteredPermits = permits?.filter((permit) => {
    const matchesSearch =
      permit.permitNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permit.propertyAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permit.propertyCity.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || permit.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleDownloadPdf = async (permitId: string) => {
    try {
      const response = await fetch(`/api/permits/${permitId}/pdf`);
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `permit-${permitId}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        toast({
          title: "Download failed",
          description: "Unable to download permit PDF.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Unable to download permit PDF.",
        variant: "destructive",
      });
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation userRole={userRole} />
        <main className="container px-4 md:px-8 py-8">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <PermitCardSkeleton key={i} />
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-1">My Permits</h1>
              <p className="text-muted-foreground">
                View and manage your burn permit applications
              </p>
            </div>
            
            <Link href="/apply">
              <Button className="gap-2" data-testid="button-new-permit">
                <Plus className="h-4 w-4" />
                New Permit
              </Button>
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search permits..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                data-testid="input-search-permits"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-40" data-testid="select-status-filter">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="denied">Denied</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <PermitCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredPermits && filteredPermits.length > 0 ? (
            <div className="space-y-4">
              {filteredPermits.map((permit) => (
                <PermitCard
                  key={permit.id}
                  permit={permit}
                  onDownload={handleDownloadPdf}
                />
              ))}
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-12 text-center">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold mb-2">
                  {permits?.length === 0 ? "No Permits Yet" : "No Matching Permits"}
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                  {permits?.length === 0
                    ? "You haven't applied for any burn permits yet. Start by checking if burning is allowed at your location."
                    : "No permits match your current filters. Try adjusting your search criteria."}
                </p>
                {permits?.length === 0 && (
                  <Link href="/check-status">
                    <Button variant="outline" className="gap-2" data-testid="button-check-status-empty">
                      Check Burn Status
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
