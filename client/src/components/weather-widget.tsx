import { Cloud, Wind, Droplets, Thermometer, Flame, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { WeatherData } from "@shared/schema";

interface WeatherWidgetProps {
  weather?: WeatherData;
  isLoading?: boolean;
  compact?: boolean;
}

const fireDangerColors = {
  low: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  moderate: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
  high: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20",
  extreme: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
};

const fireDangerLabels = {
  low: "Low Risk",
  moderate: "Moderate Risk",
  high: "High Risk",
  extreme: "Extreme Risk",
};

export function WeatherWidget({ weather, isLoading, compact = false }: WeatherWidgetProps) {
  if (isLoading) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-4">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      </Card>
    );
  }

  if (!weather) {
    return (
      <Card className="p-4">
        <div className="flex items-center justify-center gap-2 text-muted-foreground py-4">
          <AlertTriangle className="h-5 w-5" />
          <span>Weather data unavailable</span>
        </div>
      </Card>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Thermometer className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">{weather.temperature}°F</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Wind className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">{weather.windSpeed} mph {weather.windDirection}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Droplets className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">{weather.humidity}%</span>
        </div>
        <Badge variant="outline" className={fireDangerColors[weather.fireDanger]}>
          <Flame className="h-3 w-3 mr-1" />
          {fireDangerLabels[weather.fireDanger]}
        </Badge>
      </div>
    );
  }

  return (
    <Card className="p-4" data-testid="weather-widget">
      <div className="flex items-center gap-4 mb-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Cloud className="h-6 w-6 text-muted-foreground" />
        </div>
        <div>
          <div className="text-2xl font-semibold">{weather.temperature}°F</div>
          <div className="text-sm text-muted-foreground">{weather.conditions}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2 rounded-md bg-muted/50 p-2">
          <Droplets className="h-4 w-4 text-muted-foreground" />
          <div>
            <div className="text-xs text-muted-foreground">Humidity</div>
            <div className="text-sm font-medium">{weather.humidity}%</div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 rounded-md bg-muted/50 p-2">
          <Wind className="h-4 w-4 text-muted-foreground" />
          <div>
            <div className="text-xs text-muted-foreground">Wind</div>
            <div className="text-sm font-medium">{weather.windSpeed} mph {weather.windDirection}</div>
          </div>
        </div>
        
        {weather.aqi !== undefined && (
          <div className="flex items-center gap-2 rounded-md bg-muted/50 p-2">
            <Cloud className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-xs text-muted-foreground">AQI</div>
              <div className="text-sm font-medium">{weather.aqi}</div>
            </div>
          </div>
        )}
        
        <div className="flex items-center gap-2 rounded-md bg-muted/50 p-2 col-span-1">
          <Flame className="h-4 w-4 text-muted-foreground" />
          <div>
            <div className="text-xs text-muted-foreground">Fire Danger</div>
            <Badge variant="outline" className={`${fireDangerColors[weather.fireDanger]} text-xs`}>
              {fireDangerLabels[weather.fireDanger]}
            </Badge>
          </div>
        </div>
      </div>
    </Card>
  );
}
