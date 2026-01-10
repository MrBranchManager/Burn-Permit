import { Link } from "wouter";
import { Flame, MapPin, FileText, Shield, CheckCircle, Clock, Users, Loader2, XCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { BurnStatusResult } from "@shared/schema";
import { Navigation } from "@/components/navigation";

const features = [
  {
    icon: MapPin,
    title: "Location-Based Status",
    description: "Instantly check if burning is allowed at your location based on real-time conditions and local regulations.",
  },
  {
    icon: FileText,
    title: "Digital Permits",
    description: "Apply for burn permits online and receive instant approval when conditions are safe.",
  },
  {
    icon: Shield,
    title: "Safety First",
    description: "Real-time weather monitoring ensures permits are only issued when conditions are safe for burning.",
  },
];

const howItWorks = [
  {
    step: "1",
    title: "Check Your Location",
    description: "Enter your address or use GPS to check burn status at your property.",
  },
  {
    step: "2",
    title: "Apply for Permit",
    description: "Fill out a simple application with your burn details and contact information.",
  },
  {
    step: "3",
    title: "Get Approved",
    description: "Receive your digital permit and burn safely during the approved window.",
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [locationName, setLocationName] = useState<string>("Your Location");
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoordinates({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setLocationName("Your Current Location");
        },
        (error) => {
          setGeoError("Location access denied");
        },
        { timeout: 10000, maximumAge: 300000 }
      );
    }
  }, []);

  const { data: statusResult, isLoading } = useQuery<BurnStatusResult>({
    queryKey: ["/api/burn-status", coordinates?.lat, coordinates?.lng],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: coordinates!.lat.toString(),
        lng: coordinates!.lng.toString(),
      });
      const response = await fetch(`/api/burn-status?${params}`);
      if (!response.ok) throw new Error("Failed to fetch");
      return response.json();
    },
    enabled: !!coordinates,
    retry: false,
  });

  const getStatusIcon = () => {
    if (!statusResult) return null;
    if (statusResult.status === "allowed") return <CheckCircle className="h-5 w-5" />;
    if (statusResult.status === "restricted") return <XCircle className="h-5 w-5" />;
    return <AlertTriangle className="h-5 w-5" />;
  };

  const getStatusText = () => {
    if (!statusResult) return "";
    if (statusResult.status === "allowed") return "CAN BURN";
    if (statusResult.status === "restricted") return "CANNOT BURN";
    return "CONDITIONAL";
  };

  const getStatusColor = () => {
    if (!statusResult) return "bg-muted/50";
    if (statusResult.status === "allowed") return "bg-green-500/10 border-green-500/20";
    if (statusResult.status === "restricted") return "bg-red-500/10 border-red-500/20";
    return "bg-yellow-500/10 border-yellow-500/20";
  };

  const getTextColor = () => {
    if (!statusResult) return "text-muted-foreground";
    if (statusResult.status === "allowed") return "text-green-700 dark:text-green-400";
    if (statusResult.status === "restricted") return "text-red-700 dark:text-red-400";
    return "text-yellow-700 dark:text-yellow-400";
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Navigation />
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/10">
        <div className="absolute inset-0 bg-grid-pattern opacity-5" />
        <div className="container relative px-4 md:px-8 py-16 md:py-24 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                  <Flame className="h-4 w-4" />
                  Safe & Compliant Burning
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
                  Check Burn Status &{" "}
                  <span className="text-primary">Get Permits</span> Online
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground max-w-xl">
                  Your one-stop solution for checking burn restrictions and obtaining 
                  permits in your area. Stay safe, stay compliant.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/check-status">
                  <Button size="lg" className="gap-2 w-full sm:w-auto" data-testid="button-check-status-hero">
                    <MapPin className="h-5 w-5" />
                    Check Burn Status
                  </Button>
                </Link>
                <Link href="/apply">
                  <Button size="lg" variant="outline" className="gap-2 w-full sm:w-auto" data-testid="button-apply-hero">
                    <FileText className="h-5 w-5" />
                    Apply for Permit
                  </Button>
                </Link>
              </div>
              
              <div className="flex items-center gap-6 pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Free to check</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4 text-green-500" />
                  <span>Instant results</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4 text-green-500" />
                  <span>No signup required</span>
                </div>
              </div>
            </div>
            
            <div className="relative hidden lg:block">
              <div className="relative aspect-square max-w-lg mx-auto">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-3xl transform rotate-3" />
                <div className="absolute inset-0 bg-gradient-to-bl from-primary/10 to-transparent rounded-3xl transform -rotate-3" />
                <div className="relative bg-card border rounded-2xl p-8 shadow-lg">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Flame className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Burn Status Check</h3>
                        <p className="text-sm text-muted-foreground">
                          {statusResult?.zone?.name || locationName}
                        </p>
                      </div>
                    </div>
                    
                    {isLoading ? (
                      <div className="p-4 rounded-lg bg-muted/50 border flex items-center justify-center gap-2">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        <span className="text-muted-foreground">Checking your location...</span>
                      </div>
                    ) : statusResult ? (
                      <div className={`p-4 rounded-lg border ${getStatusColor()}`}>
                        <div className={`flex items-center gap-2 ${getTextColor()}`}>
                          {getStatusIcon()}
                          <span className="font-semibold">{getStatusText()}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {statusResult.canBurn 
                            ? "Current conditions are safe for controlled burning" 
                            : statusResult.reasons?.[0] || "Burning not allowed at this time"}
                        </p>
                      </div>
                    ) : geoError ? (
                      <div className="p-4 rounded-lg bg-muted/50 border">
                        <p className="text-sm text-muted-foreground">
                          Enable location access or enter your address to check burn status
                        </p>
                      </div>
                    ) : (
                      <div className="p-4 rounded-lg bg-muted/50 border flex items-center justify-center gap-2">
                        <MapPin className="h-5 w-5 text-muted-foreground" />
                        <span className="text-muted-foreground">Detecting your location...</span>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-3 rounded-lg bg-muted/50">
                        <p className="text-lg font-semibold">
                          {statusResult?.weather?.temperature ?? "--"}°F
                        </p>
                        <p className="text-xs text-muted-foreground">Temp</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-muted/50">
                        <p className="text-lg font-semibold">
                          {statusResult?.weather?.humidity ?? "--"}%
                        </p>
                        <p className="text-xs text-muted-foreground">Humidity</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-muted/50">
                        <p className="text-lg font-semibold">
                          {statusResult?.weather?.windSpeed ?? "--"} mph
                        </p>
                        <p className="text-xs text-muted-foreground">Wind</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="container px-4 md:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Why Use BurnPermit?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              We make it easy to stay compliant with local burn regulations while 
              ensuring the safety of your community.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="relative overflow-hidden group hover-elevate">
                  <CardContent className="p-6">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container px-4 md:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Get your burn permit in three simple steps
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 lg:gap-12 max-w-4xl mx-auto">
            {howItWorks.map((step, index) => (
              <div key={step.step} className="relative text-center">
                {index < howItWorks.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-1/2 w-full h-0.5 bg-border" />
                )}
                <div className="relative">
                  <div className="h-16 w-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                    {step.step}
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Link href="/check-status">
              <Button size="lg" className="gap-2" data-testid="button-get-started">
                Get Started
                <Flame className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 bg-muted/30">
        <div className="container px-4 md:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
                <Flame className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">BurnPermit</span>
            </div>
            
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} BurnPermit. All rights reserved.
            </p>
            
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <Link href="/docs" className="hover:text-foreground transition-colors">
                Help
              </Link>
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">
                Terms
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
