import { MapPin, Settings, Clock } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BurnStatusIndicator } from "./burn-status-indicator";
import { WeatherWidget } from "./weather-widget";
import type { BurnZone, WeatherData } from "@shared/schema";
import { format } from "date-fns";
import { Link } from "wouter";

interface ZoneCardProps {
  zone: BurnZone;
  weather?: WeatherData;
  onStatusToggle?: (zoneId: string, newStatus: "allowed" | "restricted") => void;
  isUpdating?: boolean;
}

export function ZoneCard({ zone, weather, onStatusToggle, isUpdating }: ZoneCardProps) {
  const handleToggle = (checked: boolean) => {
    if (onStatusToggle) {
      onStatusToggle(zone.id, checked ? "allowed" : "restricted");
    }
  };

  return (
    <Card className="overflow-hidden" data-testid={`zone-card-${zone.id}`}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-2">
        <div className="space-y-1">
          <h3 className="font-semibold text-lg">{zone.name}</h3>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {zone.county && <span>{zone.county},</span>}
            <span>{zone.state}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <BurnStatusIndicator status={zone.status} size="sm" />
          {onStatusToggle && (
            <Switch
              checked={zone.status === "allowed"}
              onCheckedChange={handleToggle}
              disabled={isUpdating}
              data-testid={`switch-zone-status-${zone.id}`}
            />
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-4">
        {zone.description && (
          <p className="text-sm text-muted-foreground mb-4">{zone.description}</p>
        )}
        
        {zone.zipCodes && zone.zipCodes.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-muted-foreground mb-1">Zip Codes:</p>
            <div className="flex flex-wrap gap-1">
              {zone.zipCodes.slice(0, 5).map((zip) => (
                <Badge key={zip} variant="secondary" className="text-xs">
                  {zip}
                </Badge>
              ))}
              {zone.zipCodes.length > 5 && (
                <Badge variant="outline" className="text-xs">
                  +{zone.zipCodes.length - 5} more
                </Badge>
              )}
            </div>
          </div>
        )}
        
        {weather && (
          <div className="mt-4">
            <WeatherWidget weather={weather} compact />
          </div>
        )}
        
        <div className="mt-4 pt-4 border-t flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <span>Wind threshold:</span>
            <span className="font-medium">{zone.windSpeedThreshold || 15} mph</span>
          </div>
          <div className="flex items-center gap-1">
            <span>Min humidity:</span>
            <span className="font-medium">{zone.humidityThreshold || 25}%</span>
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="flex items-center justify-between gap-4 pt-4 border-t">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>
            Updated {zone.updatedAt ? format(new Date(zone.updatedAt), "MMM d, h:mm a") : "N/A"}
          </span>
        </div>
        
        <Link href={`/admin/zones/${zone.id}`}>
          <Button variant="ghost" size="sm" className="gap-1" data-testid={`button-configure-zone-${zone.id}`}>
            <Settings className="h-4 w-4" />
            Configure
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

export function ZoneCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-2">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-6 w-20" />
      </CardHeader>
      <CardContent className="pt-4">
        <Skeleton className="h-4 w-full mb-4" />
        <div className="flex gap-1 mb-4">
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-5 w-14" />
        </div>
        <Skeleton className="h-20 w-full" />
      </CardContent>
      <CardFooter className="pt-4 border-t">
        <Skeleton className="h-4 w-32" />
      </CardFooter>
    </Card>
  );
}
