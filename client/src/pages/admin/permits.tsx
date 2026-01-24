import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  FileText, 
  Search, 
  Filter, 
  Check, 
  X, 
  ChevronDown,
  Loader2,
  MapPin,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Navigation } from "@/components/navigation";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { BurnPermit } from "@shared/schema";
import { format } from "date-fns";

const statusConfig = {
  pending: {
    label: "Pending",
    className: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
  },
  approved: {
    label: "Approved",
    className: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  },
  denied: {
    label: "Denied",
    className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
  expired: {
    label: "Expired",
    className: "bg-muted text-muted-foreground border-muted",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground border-muted",
  },
};

const burnTypeLabels = {
  debris: "Debris",
  agricultural: "Agricultural",
  land_clearing: "Land Clearing",
  prescribed: "Prescribed",
  other: "Other",
};

export default function AdminPermitsPage() {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const queryClientInstance = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedPermit, setSelectedPermit] = useState<BurnPermit | null>(null);
  const [actionType, setActionType] = useState<"approve" | "deny" | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [denialReason, setDenialReason] = useState("");

  const { data: permits, isLoading } = useQuery<BurnPermit[]>({
    queryKey: ["/api/admin/permits", { status: statusFilter !== "all" ? statusFilter : undefined }],
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ 
      permitId, 
      action, 
      notes, 
      reason 
    }: { 
      permitId: string; 
      action: "approve" | "deny"; 
      notes?: string; 
      reason?: string;
    }) => {
      return apiRequest("PATCH", `/api/admin/permits/${permitId}/review`, {
        action,
        reviewNotes: notes,
        denialReason: reason,
      });
    },
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/admin/permits"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: actionType === "approve" ? "Permit Approved" : "Permit Denied",
        description: `The permit has been ${actionType === "approve" ? "approved" : "denied"}.`,
      });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({
        title: "Action Failed",
        description: error.message || "Failed to process the permit review.",
        variant: "destructive",
      });
    },
  });

  const filteredPermits = permits?.filter((permit) => {
    const matchesSearch =
      permit.permitNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permit.propertyAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permit.contactName.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const openReviewDialog = (permit: BurnPermit, action: "approve" | "deny") => {
    setSelectedPermit(permit);
    setActionType(action);
    setReviewNotes("");
    setDenialReason("");
  };

  const closeDialog = () => {
    setSelectedPermit(null);
    setActionType(null);
    setReviewNotes("");
    setDenialReason("");
  };

  const handleReview = () => {
    if (!selectedPermit || !actionType) return;
    
    reviewMutation.mutate({
      permitId: selectedPermit.id,
      action: actionType,
      notes: reviewNotes,
      reason: actionType === "deny" ? denialReason : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">Permit Management</h1>
            <p className="text-muted-foreground">
              Review and manage burn permit applications
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by permit #, address, or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-search-permits"
            />
          </div>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48" data-testid="select-status-filter">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter by status" />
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
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-20 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredPermits && filteredPermits.length > 0 ? (
          <div className="space-y-4">
            {filteredPermits.map((permit) => {
              const status = statusConfig[permit.status];
              const burnType = burnTypeLabels[permit.burnType as keyof typeof burnTypeLabels] || permit.burnType;
              
              return (
                <Card key={permit.id} data-testid={`permit-row-${permit.id}`}>
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Permit #</p>
                          <p className="font-mono font-medium">{permit.permitNumber}</p>
                          <Badge variant="outline" className={`mt-1 ${status.className}`}>
                            {status.label}
                          </Badge>
                        </div>
                        
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Property</p>
                          <div className="flex items-start gap-1">
                            <MapPin className="h-3.5 w-3.5 text-muted-foreground mt-0.5" />
                            <div>
                              <p className="text-sm font-medium">{permit.propertyAddress}</p>
                              <p className="text-xs text-muted-foreground">
                                {permit.propertyCity}, {permit.propertyZipCode}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Details</p>
                          <p className="text-sm">{burnType}</p>
                          <p className="text-xs text-muted-foreground">
                            {permit.estimatedSize} {permit.sizeUnit === "acres" ? "acres" : "sq ft"}
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Planned Date</p>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            <p className="text-sm">
                              {format(new Date(permit.plannedDate), "MMM d, yyyy")}
                            </p>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            By: {permit.contactName}
                          </p>
                        </div>
                      </div>
                      
                      {permit.status === "pending" && (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1 text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-950"
                            onClick={() => openReviewDialog(permit, "approve")}
                            data-testid={`button-approve-${permit.id}`}
                          >
                            <Check className="h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                            onClick={() => openReviewDialog(permit, "deny")}
                            data-testid={`button-deny-${permit.id}`}
                          >
                            <X className="h-4 w-4" />
                            Deny
                          </Button>
                        </div>
                      )}
                    </div>
                    
                    {permit.status === "denied" && permit.denialReason && (
                      <div className="mt-4 p-3 rounded-md bg-red-500/10 border border-red-500/20">
                        <p className="text-sm text-red-700 dark:text-red-400">
                          <strong>Denial Reason:</strong> {permit.denialReason}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-12 text-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No Permits Found</h3>
              <p className="text-sm text-muted-foreground">
                {permits?.length === 0
                  ? "There are no permit applications yet."
                  : "No permits match your current filters."}
              </p>
            </CardContent>
          </Card>
        )}
      </main>

      <Dialog open={!!selectedPermit && !!actionType} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "approve" ? "Approve Permit" : "Deny Permit"}
            </DialogTitle>
            <DialogDescription>
              {actionType === "approve"
                ? "Confirm approval of this burn permit application."
                : "Provide a reason for denying this permit application."}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPermit && (
            <div className="py-4">
              <div className="rounded-md bg-muted p-4 mb-4">
                <p className="font-mono text-sm mb-1">#{selectedPermit.permitNumber}</p>
                <p className="text-sm">{selectedPermit.propertyAddress}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedPermit.contactName} - {format(new Date(selectedPermit.plannedDate), "MMM d, yyyy")}
                </p>
              </div>
              
              {actionType === "deny" && (
                <div className="space-y-2 mb-4">
                  <Label htmlFor="denial-reason">Denial Reason *</Label>
                  <Textarea
                    id="denial-reason"
                    value={denialReason}
                    onChange={(e) => setDenialReason(e.target.value)}
                    placeholder="Explain why this permit is being denied..."
                    className="min-h-20"
                    data-testid="input-denial-reason"
                  />
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="review-notes">Review Notes (Optional)</Label>
                <Textarea
                  id="review-notes"
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Add any additional notes..."
                  data-testid="input-review-notes"
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              onClick={handleReview}
              disabled={reviewMutation.isPending || (actionType === "deny" && !denialReason.trim())}
              variant={actionType === "deny" ? "destructive" : "default"}
              data-testid="button-confirm-review"
            >
              {reviewMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : actionType === "approve" ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Approve Permit
                </>
              ) : (
                <>
                  <X className="h-4 w-4 mr-2" />
                  Deny Permit
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
