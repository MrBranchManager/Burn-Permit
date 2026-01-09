import { useState, useCallback } from "react";
import { MapPin, Loader2, Navigation } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface LocationInputProps {
  value: string;
  onChange: (value: string) => void;
  onLocationDetected?: (coords: { lat: number; lng: number }) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function LocationInput({
  value,
  onChange,
  onLocationDetected,
  placeholder = "Enter address or zip code",
  disabled = false,
}: LocationInputProps) {
  const [isLocating, setIsLocating] = useState(false);
  const { toast } = useToast();

  const handleUseCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not supported",
        description: "Your browser doesn't support geolocation.",
        variant: "destructive",
      });
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        if (onLocationDetected) {
          onLocationDetected({ lat: latitude, lng: longitude });
        }

        try {
          const response = await fetch(
            `/api/geocode/reverse?lat=${latitude}&lng=${longitude}`
          );
          
          if (response.ok) {
            const data = await response.json();
            if (data.address) {
              onChange(data.address);
            }
          }
        } catch (error) {
          onChange(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
        }

        setIsLocating(false);
        toast({
          title: "Location detected",
          description: "Your current location has been set.",
        });
      },
      (error) => {
        setIsLocating(false);
        let message = "Unable to get your location.";
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = "Location permission denied. Please enable location access.";
            break;
          case error.POSITION_UNAVAILABLE:
            message = "Location information is unavailable.";
            break;
          case error.TIMEOUT:
            message = "Location request timed out.";
            break;
        }
        
        toast({
          title: "Location error",
          description: message,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, [onChange, onLocationDetected, toast]);

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="pl-9"
          disabled={disabled || isLocating}
          data-testid="input-location"
        />
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={handleUseCurrentLocation}
        disabled={disabled || isLocating}
        title="Use current location"
        data-testid="button-use-location"
      >
        {isLocating ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Navigation className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
