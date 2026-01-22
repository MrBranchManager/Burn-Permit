import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Navigation } from "@/components/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { completionReportSchema, type CompletionReportFormData, type BurnPermit } from "@shared/schema";
import { FileText, CheckCircle, AlertTriangle, ArrowLeft, Loader2, Send, Flame, MapPin, Calendar, Clock } from "lucide-react";
import { Link } from "wouter";

export default function SubmitReportPage() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/submit-report/:permitId");
  const permitId = params?.permitId;
  const { toast } = useToast();
  const { userRole } = useAuth();

  const { data: permit, isLoading: permitLoading } = useQuery<BurnPermit>({
    queryKey: ["/api/permits", permitId],
    enabled: !!permitId,
  });

  const { data: existingReport, isLoading: reportLoading } = useQuery({
    queryKey: ["/api/permits", permitId, "completion-report"],
    enabled: !!permitId,
  });

  const form = useForm<CompletionReportFormData>({
    resolver: zodResolver(completionReportSchema),
    defaultValues: {
      permitId: permitId || "",
      actualBurnDate: "",
      actualStartTime: "",
      actualEndTime: "",
      actualSize: undefined,
      sizeUnit: "sq_ft",
      weatherConditions: "",
      windSpeed: undefined,
      temperature: undefined,
      humidity: undefined,
      fireContained: true,
      equipmentUsed: "",
      personnelCount: undefined,
      safetyMeasures: "",
      issuesEncountered: false,
      issueDescription: "",
      additionalNotes: "",
    },
  });

  useEffect(() => {
    if (permitId) {
      form.setValue("permitId", permitId);
    }
  }, [permitId, form]);

  const submitMutation = useMutation({
    mutationFn: async (data: CompletionReportFormData) => {
      const response = await apiRequest("POST", "/api/completion-reports", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Report Submitted",
        description: "Your burn completion report has been submitted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/permits"] });
      setLocation("/my-permits");
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit completion report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CompletionReportFormData) => {
    submitMutation.mutate(data);
  };

  const issuesEncountered = form.watch("issuesEncountered");

  if (permitLoading || reportLoading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navigation userRole={userRole} />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!permit) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navigation userRole={userRole} />
        <div className="container px-4 md:px-8 py-8">
          <Card>
            <CardContent className="py-12 text-center">
              <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-4" />
              <h2 className="text-xl font-semibold mb-2">Permit Not Found</h2>
              <p className="text-muted-foreground mb-4">
                The permit you're looking for doesn't exist or you don't have access to it.
              </p>
              <Link href="/my-permits">
                <Button data-testid="button-back-to-permits">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to My Permits
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (existingReport) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navigation userRole={userRole} />
        <div className="container px-4 md:px-8 py-8">
          <Card>
            <CardContent className="py-12 text-center">
              <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
              <h2 className="text-xl font-semibold mb-2">Report Already Submitted</h2>
              <p className="text-muted-foreground mb-4">
                A completion report has already been submitted for this permit.
              </p>
              <Link href="/my-permits">
                <Button data-testid="button-back-to-permits">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to My Permits
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (permit.status !== "approved") {
    return (
      <div className="flex flex-col min-h-screen">
        <Navigation userRole={userRole} />
        <div className="container px-4 md:px-8 py-8">
          <Card>
            <CardContent className="py-12 text-center">
              <AlertTriangle className="h-12 w-12 mx-auto text-yellow-500 mb-4" />
              <h2 className="text-xl font-semibold mb-2">Permit Not Approved</h2>
              <p className="text-muted-foreground mb-4">
                You can only submit completion reports for approved permits.
              </p>
              <Link href="/my-permits">
                <Button data-testid="button-back-to-permits">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to My Permits
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navigation userRole={userRole} />
      <div className="container px-4 md:px-8 py-8">
        <div className="mb-6">
          <Link href="/my-permits">
            <Button variant="ghost" size="sm" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to My Permits
            </Button>
          </Link>
        </div>

        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Submit Completion Report</h1>
            <p className="text-muted-foreground">
              Report the details of your completed burn for permit {permit.permitNumber}
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Permit Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Flame className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Burn Type</p>
                    <p className="text-sm text-muted-foreground capitalize">{permit.burnType.replace("_", " ")}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Location</p>
                    <p className="text-sm text-muted-foreground">{permit.propertyAddress}, {permit.propertyCity}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Planned Date</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(permit.plannedDate), "PPP")}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Valid Until</p>
                    <p className="text-sm text-muted-foreground">
                      {permit.validUntil ? format(new Date(permit.validUntil), "PPP") : "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Burn Execution Details</CardTitle>
                  <CardDescription>
                    Provide details about when and how the burn was conducted
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="actualBurnDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Actual Burn Date *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-burn-date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="actualStartTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Time</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} data-testid="input-start-time" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="actualEndTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>End Time</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} data-testid="input-end-time" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="actualSize"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Actual Burn Size</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="e.g., 500"
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                              value={field.value ?? ""}
                              data-testid="input-actual-size"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="sizeUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-size-unit">
                                <SelectValue placeholder="Select unit" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="sq_ft">Square Feet</SelectItem>
                              <SelectItem value="acres">Acres</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Weather Conditions</CardTitle>
                  <CardDescription>
                    Record the weather conditions during the burn
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="weatherConditions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>General Conditions</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Clear, sunny, light breeze" {...field} data-testid="input-weather" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid gap-4 md:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="windSpeed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Wind Speed (mph)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="e.g., 5"
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              value={field.value ?? ""}
                              data-testid="input-wind-speed"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="temperature"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Temperature (°F)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="e.g., 72"
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              value={field.value ?? ""}
                              data-testid="input-temperature"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="humidity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Humidity (%)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="e.g., 45"
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              value={field.value ?? ""}
                              data-testid="input-humidity"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Safety & Compliance</CardTitle>
                  <CardDescription>
                    Confirm safety measures and report any issues
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="fireContained"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Fire Was Fully Contained</FormLabel>
                          <FormDescription>
                            The fire remained within designated boundaries throughout the burn
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-fire-contained"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="personnelCount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Personnel Present</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            placeholder="e.g., 3"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                            value={field.value ?? ""}
                            data-testid="input-personnel"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="equipmentUsed"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Equipment Used</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="List any equipment used (e.g., fire extinguishers, hoses, rakes)"
                            {...field}
                            data-testid="input-equipment"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="safetyMeasures"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Safety Measures Taken</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe safety precautions taken during the burn"
                            {...field}
                            data-testid="input-safety"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="issuesEncountered"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Issues Encountered</FormLabel>
                          <FormDescription>
                            Were there any problems or incidents during the burn?
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-issues"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {issuesEncountered && (
                    <FormField
                      control={form.control}
                      name="issueDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Describe Issues *</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Please describe any issues or incidents that occurred"
                              {...field}
                              data-testid="input-issue-description"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Additional Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="additionalNotes"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea
                            placeholder="Any additional comments or observations about the burn"
                            {...field}
                            data-testid="input-notes"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <div className="flex justify-end gap-4">
                <Link href="/my-permits">
                  <Button type="button" variant="outline" data-testid="button-cancel">
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="gap-2"
                  data-testid="button-submit-report"
                >
                  {submitMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Report
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
