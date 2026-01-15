import { FileText, MapPin, Calendar, Clock, Download, ChevronRight, User, ClipboardCheck, CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { BurnPermit, BurnCompletionReport } from "@shared/schema";
import { format } from "date-fns";

interface PermitCardProps {
  permit: BurnPermit;
  showActions?: boolean;
  onDownload?: (permitId: string) => void;
}

const statusConfig = {
  pending: {
    label: "Pending",
    variant: "secondary" as const,
    className: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
  },
  approved: {
    label: "Approved",
    variant: "secondary" as const,
    className: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  },
  denied: {
    label: "Denied",
    variant: "secondary" as const,
    className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
  expired: {
    label: "Expired",
    variant: "secondary" as const,
    className: "bg-muted text-muted-foreground border-muted",
  },
  cancelled: {
    label: "Cancelled",
    variant: "secondary" as const,
    className: "bg-muted text-muted-foreground border-muted",
  },
};

const burnTypeLabels = {
  debris: "Debris Burning",
  agricultural: "Agricultural",
  land_clearing: "Land Clearing",
  prescribed: "Prescribed Burn",
  other: "Other",
};

const reportStatusConfig = {
  submitted: { label: "Report Submitted", className: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20" },
  reviewed: { label: "Report Reviewed", className: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20" },
  compliant: { label: "Compliant", className: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20" },
  non_compliant: { label: "Non-Compliant", className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20" },
};

export function PermitCard({ permit, showActions = true, onDownload }: PermitCardProps) {
  const status = statusConfig[permit.status];
  const burnTypeLabel = burnTypeLabels[permit.burnType as keyof typeof burnTypeLabels] || permit.burnType;

  const { data: completionReport, isLoading: reportLoading } = useQuery<BurnCompletionReport | null>({
    queryKey: ["/api/permits", permit.id, "completion-report"],
    enabled: permit.status === "approved",
    retry: false,
  });

  const reportStatus = completionReport ? reportStatusConfig[completionReport.status as keyof typeof reportStatusConfig] : null;

  return (
    <Card className="overflow-hidden" data-testid={`permit-card-${permit.id}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="font-mono text-sm text-muted-foreground">
            #{permit.permitNumber}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className={status.className}>
            {status.label}
          </Badge>
          {reportStatus && (
            <Badge variant="outline" className={reportStatus.className}>
              <ClipboardCheck className="h-3 w-3 mr-1" />
              {reportStatus.label}
            </Badge>
          )}
          {permit.status === "approved" && !completionReport && !reportLoading && (
            <Badge variant="outline" className="bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20">
              <AlertCircle className="h-3 w-3 mr-1" />
              Report Needed
            </Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium">{permit.propertyAddress}</p>
                <p className="text-sm text-muted-foreground">
                  {permit.propertyCity}, {permit.propertyZipCode}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{burnTypeLabel}</span>
            </div>
            
            {permit.estimatedSize && (
              <div className="text-sm text-muted-foreground">
                Size: {permit.estimatedSize} {permit.sizeUnit === "acres" ? "acres" : "sq ft"}
              </div>
            )}
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">
                Planned: {format(new Date(permit.plannedDate), "MMM d, yyyy")}
              </span>
            </div>
            
            {permit.status === "approved" && permit.validUntil && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                  Valid until: {format(new Date(permit.validUntil), "MMM d, yyyy")}
                </span>
              </div>
            )}
            
            {permit.reviewedById && (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Reviewed
                </span>
              </div>
            )}
          </div>
        </div>
        
        {permit.status === "denied" && permit.denialReason && (
          <div className="mt-4 p-3 rounded-md bg-red-500/10 border border-red-500/20">
            <p className="text-sm text-red-700 dark:text-red-400">
              <strong>Denial Reason:</strong> {permit.denialReason}
            </p>
          </div>
        )}
      </CardContent>
      
      {showActions && (
        <CardFooter className="flex items-center justify-between gap-4 pt-4 border-t flex-wrap">
          <Link href={`/permits/${permit.id}`}>
            <Button variant="ghost" size="sm" className="gap-1" data-testid={`button-view-permit-${permit.id}`}>
              View Details
              <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
          
          <div className="flex items-center gap-2 flex-wrap">
            {permit.status === "approved" && !completionReport && !reportLoading && (
              <Link href={`/submit-report/${permit.id}`}>
                <Button 
                  variant="default" 
                  size="sm" 
                  className="gap-2"
                  data-testid={`button-submit-report-${permit.id}`}
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Submit Report
                </Button>
              </Link>
            )}
            {permit.status === "approved" && onDownload && (
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2"
                onClick={() => onDownload(permit.id)}
                data-testid={`button-download-permit-${permit.id}`}
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

export function PermitCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-5 w-16" />
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      </CardContent>
      <CardFooter className="pt-4 border-t">
        <Skeleton className="h-8 w-24" />
      </CardFooter>
    </Card>
  );
}
