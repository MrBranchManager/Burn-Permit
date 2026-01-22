import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { 
  ChevronLeft, 
  ChevronRight, 
  MapPin, 
  Flame, 
  User, 
  Check, 
  Loader2,
  Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Navigation } from "@/components/navigation";
import { LocationInput } from "@/components/location-input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { permitApplicationSchema, type PermitApplicationFormData } from "@shared/schema";

const steps = [
  { id: 1, title: "Property Details", icon: MapPin },
  { id: 2, title: "Burn Details", icon: Flame },
  { id: 3, title: "Contact Info", icon: User },
];

const burnTypes = [
  { value: "debris", label: "Debris Burning", description: "Yard waste, leaves, branches" },
  { value: "agricultural", label: "Agricultural", description: "Crop residue, field burning" },
  { value: "land_clearing", label: "Land Clearing", description: "Brush and vegetation removal" },
  { value: "prescribed", label: "Prescribed Burn", description: "Controlled fire for land management" },
  { value: "other", label: "Other", description: "Other burning activities" },
];

export default function ApplyPage() {
  const [, navigate] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const { toast } = useToast();
  const { isAuthenticated, user, userRole } = useAuth();

  const form = useForm<PermitApplicationFormData>({
    resolver: zodResolver(permitApplicationSchema),
    defaultValues: {
      propertyAddress: "",
      propertyCity: "",
      propertyZipCode: "",
      burnType: "debris",
      burnDescription: "",
      estimatedSize: 0,
      sizeUnit: "sq_ft",
      plannedDate: "",
      contactName: user?.firstName && user?.lastName 
        ? `${user.firstName} ${user.lastName}` 
        : "",
      contactPhone: "",
      contactEmail: user?.email || "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: PermitApplicationFormData) => {
      const response = await apiRequest("POST", "/api/permits", data);
      return response;
    },
    onSuccess: (data) => {
      toast({
        title: "Permit Application Submitted",
        description: `Your application has been submitted. Permit ID: ${data.permitNumber}`,
      });
      navigate(`/permits/${data.id}`);
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit permit application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleNext = async () => {
    let fieldsToValidate: (keyof PermitApplicationFormData)[] = [];
    
    if (currentStep === 1) {
      fieldsToValidate = ["propertyAddress", "propertyCity", "propertyZipCode"];
    } else if (currentStep === 2) {
      fieldsToValidate = ["burnType", "estimatedSize", "plannedDate"];
    }
    
    const isValid = await form.trigger(fieldsToValidate);
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, 3));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const onSubmit = (data: PermitApplicationFormData) => {
    submitMutation.mutate(data);
  };

  const handleLocationDetected = (coords: { lat: number; lng: number }) => {
    form.setValue("propertyLatitude", coords.lat);
    form.setValue("propertyLongitude", coords.lng);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation userRole={userRole} />
        <main className="container px-4 md:px-8 py-12">
          <Card className="max-w-lg mx-auto">
            <CardHeader className="text-center">
              <CardTitle>Sign In Required</CardTitle>
              <CardDescription>
                You need to sign in to apply for a burn permit.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <a href="/api/login">
                <Button className="gap-2" data-testid="button-sign-in-to-apply">
                  Sign In to Continue
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </a>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold mb-3">
              Apply for Burn Permit
            </h1>
            <p className="text-muted-foreground">
              Complete the application to request a burn permit for your property.
            </p>
          </div>

          <div className="flex items-center justify-center mb-8">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              
              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : isCompleted
                          ? "bg-green-500 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                    </div>
                    <span className={`text-xs mt-1 ${isActive ? "font-medium" : "text-muted-foreground"}`}>
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`w-16 md:w-24 h-0.5 mx-2 ${
                        isCompleted ? "bg-green-500" : "bg-muted"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <Card>
                <CardContent className="p-6">
                  {currentStep === 1 && (
                    <div className="space-y-6" data-testid="step-property-details">
                      <div>
                        <h2 className="text-xl font-semibold mb-1">Property Details</h2>
                        <p className="text-sm text-muted-foreground">
                          Enter the location where the burn will take place.
                        </p>
                      </div>

                      <FormField
                        control={form.control}
                        name="propertyAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Property Address *</FormLabel>
                            <FormControl>
                              <LocationInput
                                value={field.value}
                                onChange={field.onChange}
                                onLocationDetected={handleLocationDetected}
                                placeholder="Enter street address"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="propertyCity"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>City *</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="City" data-testid="input-city" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="propertyZipCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Zip Code *</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="12345" data-testid="input-zip" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="space-y-6" data-testid="step-burn-details">
                      <div>
                        <h2 className="text-xl font-semibold mb-1">Burn Details</h2>
                        <p className="text-sm text-muted-foreground">
                          Provide information about what you plan to burn.
                        </p>
                      </div>

                      <FormField
                        control={form.control}
                        name="burnType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Type of Burn *</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="grid grid-cols-1 gap-3"
                              >
                                {burnTypes.map((type) => (
                                  <div
                                    key={type.value}
                                    className={`flex items-start space-x-3 p-4 rounded-lg border cursor-pointer transition-colors hover-elevate ${
                                      field.value === type.value
                                        ? "border-primary bg-primary/5"
                                        : "border-border"
                                    }`}
                                    onClick={() => field.onChange(type.value)}
                                  >
                                    <RadioGroupItem value={type.value} id={type.value} />
                                    <div className="flex-1">
                                      <Label htmlFor={type.value} className="font-medium cursor-pointer">
                                        {type.label}
                                      </Label>
                                      <p className="text-sm text-muted-foreground">
                                        {type.description}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="estimatedSize"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Estimated Size *</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  placeholder="100"
                                  data-testid="input-size"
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
                                    <SelectValue />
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

                      <FormField
                        control={form.control}
                        name="plannedDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Planned Burn Date *</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                min={new Date().toISOString().split("T")[0]}
                                data-testid="input-planned-date"
                              />
                            </FormControl>
                            <FormDescription>
                              Select the date you plan to conduct the burn
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="burnDescription"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Additional Details</FormLabel>
                            <FormControl>
                              <Textarea
                                {...field}
                                placeholder="Describe what you will be burning and any other relevant details..."
                                className="min-h-24"
                                data-testid="input-description"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="space-y-6" data-testid="step-contact-info">
                      <div>
                        <h2 className="text-xl font-semibold mb-1">Contact Information</h2>
                        <p className="text-sm text-muted-foreground">
                          Provide contact details for the responsible party.
                        </p>
                      </div>

                      <FormField
                        control={form.control}
                        name="contactName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name *</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="John Doe" data-testid="input-contact-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="contactPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number *</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="(555) 123-4567" data-testid="input-contact-phone" />
                            </FormControl>
                            <FormDescription>
                              We may need to contact you regarding your permit
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="contactEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email Address</FormLabel>
                            <FormControl>
                              <Input {...field} type="email" placeholder="john@example.com" data-testid="input-contact-email" />
                            </FormControl>
                            <FormDescription>
                              Optional - for permit notifications
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Alert>
                        <Info className="h-4 w-4" />
                        <AlertDescription>
                          By submitting this application, you agree to follow all local burn 
                          regulations and safety guidelines. Your permit is subject to approval 
                          based on current conditions.
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                </CardContent>

                <div className="flex items-center justify-between gap-4 p-6 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    disabled={currentStep === 1}
                    className="gap-2"
                    data-testid="button-back"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Back
                  </Button>

                  {currentStep < 3 ? (
                    <Button
                      type="button"
                      onClick={handleNext}
                      className="gap-2"
                      data-testid="button-next"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={submitMutation.isPending}
                      className="gap-2"
                      data-testid="button-submit"
                    >
                      {submitMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          Submit Application
                          <Check className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </Card>
            </form>
          </Form>
        </div>
      </main>
    </div>
  );
}
