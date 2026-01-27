import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Search, Loader2, ArrowRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Navigation } from "@/components/navigation";
import { LocationInput } from "@/components/location-input";
import { BurnStatusCard } from "@/components/burn-status-indicator";
import { WeatherWidget } from "@/components/weather-widget";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import type { BurnStatusResult } from "@shared/schema";

export default function CheckStatusPage() {
  const { userRole } = useAuth();
  const [location, setLocation] = useState("");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [searchTriggered, setSearchTriggered] = useState(false);

  const { data: statusResult, isLoading, error, refetch } = useQuery<BurnStatusResult>({
    queryKey: ["/api/burn-status", location, coordinates],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (coordinates) {
        params.set("lat", coordinates.lat.toString());
        params.set("lng", coordinates.lng.toString());
      } else if (location) {
        params.set("address", location);
      }
      
      const response = await fetch(`/api/burn-status?${params}`);
      if (!response.ok) {
        throw new Error("Failed to check burn status");
      }
      return response.json();
    },
    enabled: searchTriggered && (!!location || !!coordinates),
  });

  const handleSearch = () => {
    if (location || coordinates) {
      setSearchTriggered(true);
      refetch();
    }
  };

  const handleLocationDetected = (coords: { lat: number; lng: number }) => {
    setCoordinates(coords);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold mb-3">
              Check Burn Status
            </h1>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Enter your location to check if burning is currently allowed in your area.
            </p>
          </div>

          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div onKeyDown={handleKeyDown}>
                  <LocationInput
                    value={location}
                    onChange={(val) => {
                      setLocation(val);
                      setCoordinates(null);
                      setSearchTriggered(false);
                    }}
                    onLocationDetected={handleLocationDetected}
                    placeholder="Enter address, city, or zip code"
                  />
                </div>
                
                <Button 
                  onClick={handleSearch} 
                  className="w-full gap-2"
                  disabled={isLoading || (!location && !coordinates)}
                  data-testid="button-check-status"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Checking...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      Check Status
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>
                Unable to check burn status. Please try again or verify your location.
              </AlertDescription>
            </Alert>
          )}

          {statusResult && !isLoading && (
            <div className="space-y-6" data-testid="burn-status-result">
              <BurnStatusCard 
                status={statusResult.status} 
                reasons={statusResult.reasons}
              />

              {statusResult.weather && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Current Weather Conditions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <WeatherWidget weather={statusResult.weather} />
                  </CardContent>
                </Card>
              )}

              {(statusResult.zone || statusResult.detectedZipCode) && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      Location Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {statusResult.detectedZipCode && (
                        <p className="text-sm text-muted-foreground">
                          ZIP Code: <span className="font-medium text-foreground">{statusResult.detectedZipCode}</span>
                        </p>
                      )}
                      {statusResult.zone && (
                        <>
                          <p className="font-medium">{statusResult.zone.name}</p>
                          {statusResult.zone.county && (
                            <p className="text-sm text-muted-foreground">
                              {statusResult.zone.county}, {statusResult.zone.state}
                            </p>
                          )}
                          {statusResult.zone.description && (
                            <p className="text-sm text-muted-foreground mt-2">
                              {statusResult.zone.description}
                            </p>
                          )}
                        </>
                      )}
                      {!statusResult.zone && statusResult.detectedZipCode && (
                        <p className="text-sm text-muted-foreground">
                          No specific burn zone defined for this ZIP code.
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {statusResult.canBurn && (
                <div className="flex justify-center">
                  <Link href="/apply">
                    <Button size="lg" className="gap-2" data-testid="button-apply-for-permit">
                      Apply for Burn Permit
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              )}

              {!statusResult.canBurn && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Burning is not currently allowed at this location. Check back later 
                    when conditions improve, or contact your local fire department for 
                    more information.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {!searchTriggered && !statusResult && (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <MapPin className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold mb-2">Enter Your Location</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Use the search box above to check burn status at any location. 
                  You can enter an address, city, or zip code, or use your current location.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
