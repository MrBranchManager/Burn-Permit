import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MapPin, Plus, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Navigation } from "@/components/navigation";
import { ZoneCard, ZoneCardSkeleton } from "@/components/zone-card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { insertBurnZoneSchema, type BurnZone } from "@shared/schema";

const createZoneFormSchema = insertBurnZoneSchema.extend({
  zipCodesInput: z.string().optional(),
  latitudeInput: z.string().optional(),
  longitudeInput: z.string().optional(),
  radiusInput: z.string().optional(),
}).omit({
  zipCodes: true,
  latitude: true,
  longitude: true,
  radius: true,
  createdById: true,
});

type CreateZoneFormData = z.infer<typeof createZoneFormSchema>;

export default function AdminZonesPage() {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const queryClientInstance = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [updatingZoneId, setUpdatingZoneId] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const form = useForm<CreateZoneFormData>({
    resolver: zodResolver(createZoneFormSchema),
    defaultValues: {
      name: "",
      description: "",
      county: "",
      state: "ID",
      zipCodesInput: "",
      status: "allowed",
      windSpeedThreshold: 15,
      humidityThreshold: 25,
      latitudeInput: "",
      longitudeInput: "",
      radiusInput: "",
    },
  });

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

  const createZoneMutation = useMutation({
    mutationFn: async (data: CreateZoneFormData) => {
      const payload = {
        name: data.name,
        description: data.description || null,
        county: data.county,
        state: data.state,
        zipCodes: data.zipCodesInput ? data.zipCodesInput.split(",").map((z) => z.trim()).filter(Boolean) : [],
        status: data.status,
        windSpeedThreshold: data.windSpeedThreshold,
        humidityThreshold: data.humidityThreshold,
        latitude: data.latitudeInput ? data.latitudeInput : null,
        longitude: data.longitudeInput ? data.longitudeInput : null,
        radius: data.radiusInput ? data.radiusInput : null,
      };
      return apiRequest("POST", "/api/admin/zones", payload);
    },
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/admin/zones"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Zone Created",
        description: "The new burn zone has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create zone.",
        variant: "destructive",
      });
    },
  });

  const handleStatusToggle = (zoneId: string, newStatus: "allowed" | "restricted") => {
    setUpdatingZoneId(zoneId);
    updateStatusMutation.mutate({ zoneId, status: newStatus });
  };

  const onSubmit = (data: CreateZoneFormData) => {
    createZoneMutation.mutate(data);
  };

  const filteredZones = zones?.filter((zone) => {
    const matchesSearch =
      zone.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      zone.county?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      zone.zipCodes?.some((zip) => zip.includes(searchTerm));
    
    return matchesSearch;
  });

  const CreateZoneDialog = () => (
    <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2" data-testid="button-add-zone">
          <Plus className="h-4 w-4" />
          Add Zone
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Burn Zone</DialogTitle>
          <DialogDescription>
            Define a new burn zone with its boundaries and safety thresholds.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Zone Name *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Ada County North"
                        {...field}
                        data-testid="input-zone-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="county"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>County *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Ada"
                        {...field}
                        value={field.value || ""}
                        data-testid="input-zone-county"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>State</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-zone-state">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="ID">Idaho</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Initial Status</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-zone-status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="allowed">Allowed</SelectItem>
                        <SelectItem value="conditional">Conditional</SelectItem>
                        <SelectItem value="restricted">Restricted</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the zone boundaries and any special considerations..."
                      {...field}
                      value={field.value || ""}
                      data-testid="input-zone-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="zipCodesInput"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ZIP Codes (comma-separated)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., 83701, 83702, 83703"
                      {...field}
                      data-testid="input-zone-zipcodes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="border-t pt-4">
              <h4 className="font-medium mb-3">Weather Thresholds</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="windSpeedThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Wind Speed (mph)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={field.value ?? 15}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                          data-testid="input-zone-wind-threshold"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="humidityThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Min Humidity (%)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={field.value ?? 25}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                          data-testid="input-zone-humidity-threshold"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="border-t pt-4">
              <h4 className="font-medium mb-3">Geographic Coordinates (Optional)</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="latitudeInput"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Latitude</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., 43.6150"
                          {...field}
                          data-testid="input-zone-latitude"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="longitudeInput"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Longitude</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., -116.2023"
                          {...field}
                          data-testid="input-zone-longitude"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="radiusInput"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Radius (miles)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., 25"
                          {...field}
                          data-testid="input-zone-radius"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateDialogOpen(false)}
                data-testid="button-cancel-zone"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createZoneMutation.isPending}
                data-testid="button-submit-zone"
              >
                {createZoneMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Zone"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );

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
          
          <CreateZoneDialog />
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
                <Button className="gap-2" onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-first-zone">
                  <Plus className="h-4 w-4" />
                  Create First Zone
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
