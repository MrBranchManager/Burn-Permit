import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Navigation } from "@/components/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  ClipboardCheck, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  FileText,
  Loader2,
  TrendingUp,
  Users,
  BarChart3,
  Eye
} from "lucide-react";

interface CompletionReport {
  id: string;
  permitId: string;
  submittedById: string;
  actualBurnDate: string;
  actualStartTime?: string;
  actualEndTime?: string;
  actualSize?: string;
  sizeUnit: string;
  weatherConditions?: string;
  windSpeed?: number;
  temperature?: number;
  humidity?: number;
  fireContained: boolean;
  equipmentUsed?: string;
  personnelCount?: number;
  safetyMeasures?: string;
  issuesEncountered: boolean;
  issueDescription?: string;
  additionalNotes?: string;
  status: string;
  reviewedById?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  complianceScore?: number;
  createdAt: string;
  permit?: {
    permitNumber: string;
    propertyAddress: string;
    propertyCity: string;
    burnType: string;
  };
  submitter?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

interface ComplianceStats {
  totalReports: number;
  pendingReviews: number;
  compliantCount: number;
  nonCompliantCount: number;
  activePermits: number;
  complianceRate: number;
}

export default function CompliancePage() {
  const [selectedReport, setSelectedReport] = useState<CompletionReport | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewStatus, setReviewStatus] = useState<string>("");
  const [complianceScore, setComplianceScore] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();
  const { userRole } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<ComplianceStats>({
    queryKey: ["/api/admin/compliance-stats"],
  });

  const { data: reports, isLoading: reportsLoading } = useQuery<CompletionReport[]>({
    queryKey: ["/api/admin/completion-reports", statusFilter],
    queryFn: async () => {
      const url = statusFilter === "all" 
        ? "/api/admin/completion-reports"
        : `/api/admin/completion-reports?status=${statusFilter}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch reports");
      return res.json();
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, notes, score }: { id: string; status: string; notes: string; score?: number }) => {
      const response = await apiRequest("PATCH", `/api/admin/completion-reports/${id}/review`, {
        status,
        reviewNotes: notes,
        complianceScore: score,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Review Submitted",
        description: "The completion report has been reviewed successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/completion-reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/compliance-stats"] });
      setReviewDialogOpen(false);
      setSelectedReport(null);
      setReviewNotes("");
      setReviewStatus("");
      setComplianceScore("");
    },
    onError: () => {
      toast({
        title: "Review Failed",
        description: "Failed to submit review. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleReview = () => {
    if (!selectedReport || !reviewStatus) return;
    reviewMutation.mutate({
      id: selectedReport.id,
      status: reviewStatus,
      notes: reviewNotes,
      score: complianceScore ? parseInt(complianceScore) : undefined,
    });
  };

  const openReviewDialog = (report: CompletionReport) => {
    setSelectedReport(report);
    setReviewNotes(report.reviewNotes || "");
    setReviewStatus(report.status === "submitted" ? "" : report.status);
    setComplianceScore(report.complianceScore?.toString() || "");
    setReviewDialogOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "submitted":
        return <Badge variant="outline" className="gap-1"><Clock className="h-3 w-3" /> Pending Review</Badge>;
      case "reviewed":
        return <Badge variant="secondary" className="gap-1"><Eye className="h-3 w-3" /> Reviewed</Badge>;
      case "compliant":
        return <Badge className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 gap-1"><CheckCircle className="h-3 w-3" /> Compliant</Badge>;
      case "non_compliant":
        return <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" /> Non-Compliant</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredReports = reports?.filter(r => 
    statusFilter === "all" || r.status === statusFilter
  ) || [];

  return (
    <div className="flex flex-col min-h-screen">
      <Navigation userRole={userRole} />
      <div className="container px-4 md:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Compliance Tracking</h1>
          <p className="text-muted-foreground">
            Review post-burn completion reports and track compliance
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalReports || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
              <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {stats?.pendingReviews || 0}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
              <CardTitle className="text-sm font-medium">Compliant</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {stats?.compliantCount || 0}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
              <CardTitle className="text-sm font-medium">Compliance Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">
                  {stats?.complianceRate || 0}%
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5" />
                  Completion Reports
                </CardTitle>
                <CardDescription>Review and assess post-burn compliance</CardDescription>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Reports</SelectItem>
                  <SelectItem value="submitted">Pending Review</SelectItem>
                  <SelectItem value="reviewed">Reviewed</SelectItem>
                  <SelectItem value="compliant">Compliant</SelectItem>
                  <SelectItem value="non_compliant">Non-Compliant</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {reportsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                    <Skeleton className="h-8 w-24" />
                  </div>
                ))}
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Reports Found</h3>
                <p className="text-muted-foreground">
                  {statusFilter === "all" 
                    ? "No completion reports have been submitted yet."
                    : `No reports with status "${statusFilter.replace("_", " ")}".`}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReports.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-lg hover-elevate"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{report.permit?.permitNumber || "Unknown Permit"}</span>
                        {getStatusBadge(report.status)}
                        {report.issuesEncountered && (
                          <Badge variant="outline" className="gap-1 border-yellow-500/50 text-yellow-700 dark:text-yellow-400">
                            <AlertTriangle className="h-3 w-3" />
                            Issues Reported
                          </Badge>
                        )}
                        {!report.fireContained && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Fire Not Contained
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {report.permit?.propertyAddress}, {report.permit?.propertyCity}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Burn Date: {format(new Date(report.actualBurnDate), "PPP")} |{" "}
                        Submitted by: {report.submitter?.firstName} {report.submitter?.lastName}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => openReviewDialog(report)}
                      data-testid={`button-review-${report.id}`}
                    >
                      {report.status === "submitted" ? "Review" : "View Details"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Completion Report</DialogTitle>
            <DialogDescription>
              {selectedReport?.permit?.permitNumber} - {selectedReport?.permit?.propertyAddress}
            </DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-6">
              <Tabs defaultValue="details">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="weather">Weather</TabsTrigger>
                  <TabsTrigger value="safety">Safety</TabsTrigger>
                </TabsList>
                <TabsContent value="details" className="space-y-4 mt-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label className="text-muted-foreground">Burn Date</Label>
                      <p className="font-medium">{format(new Date(selectedReport.actualBurnDate), "PPP")}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Time</Label>
                      <p className="font-medium">
                        {selectedReport.actualStartTime || "N/A"} - {selectedReport.actualEndTime || "N/A"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Burn Type</Label>
                      <p className="font-medium capitalize">{selectedReport.permit?.burnType.replace("_", " ")}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Actual Size</Label>
                      <p className="font-medium">
                        {selectedReport.actualSize || "N/A"} {selectedReport.sizeUnit === "sq_ft" ? "sq ft" : "acres"}
                      </p>
                    </div>
                  </div>
                  {selectedReport.additionalNotes && (
                    <div>
                      <Label className="text-muted-foreground">Additional Notes</Label>
                      <p className="mt-1">{selectedReport.additionalNotes}</p>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="weather" className="space-y-4 mt-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <Label className="text-muted-foreground">Wind Speed</Label>
                      <p className="font-medium">{selectedReport.windSpeed ?? "N/A"} mph</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Temperature</Label>
                      <p className="font-medium">{selectedReport.temperature ?? "N/A"}°F</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Humidity</Label>
                      <p className="font-medium">{selectedReport.humidity ?? "N/A"}%</p>
                    </div>
                  </div>
                  {selectedReport.weatherConditions && (
                    <div>
                      <Label className="text-muted-foreground">Conditions</Label>
                      <p className="mt-1">{selectedReport.weatherConditions}</p>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="safety" className="space-y-4 mt-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="flex items-center gap-2">
                      {selectedReport.fireContained ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <span>Fire {selectedReport.fireContained ? "was" : "was NOT"} contained</span>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Personnel Count</Label>
                      <p className="font-medium">{selectedReport.personnelCount ?? "N/A"}</p>
                    </div>
                  </div>
                  {selectedReport.equipmentUsed && (
                    <div>
                      <Label className="text-muted-foreground">Equipment Used</Label>
                      <p className="mt-1">{selectedReport.equipmentUsed}</p>
                    </div>
                  )}
                  {selectedReport.safetyMeasures && (
                    <div>
                      <Label className="text-muted-foreground">Safety Measures</Label>
                      <p className="mt-1">{selectedReport.safetyMeasures}</p>
                    </div>
                  )}
                  {selectedReport.issuesEncountered && (
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="h-5 w-5 text-yellow-600" />
                        <span className="font-medium text-yellow-700 dark:text-yellow-400">Issues Reported</span>
                      </div>
                      <p>{selectedReport.issueDescription || "No description provided"}</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <div className="border-t pt-4 space-y-4">
                <h4 className="font-semibold">Review Decision</h4>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="review-status">Compliance Status *</Label>
                    <Select value={reviewStatus} onValueChange={setReviewStatus}>
                      <SelectTrigger id="review-status" data-testid="select-review-status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="reviewed">Reviewed (Pending Final Decision)</SelectItem>
                        <SelectItem value="compliant">Compliant</SelectItem>
                        <SelectItem value="non_compliant">Non-Compliant</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="compliance-score">Compliance Score (0-100)</Label>
                    <Input
                      id="compliance-score"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="e.g., 85"
                      value={complianceScore}
                      onChange={(e) => setComplianceScore(e.target.value)}
                      data-testid="input-compliance-score"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="review-notes">Review Notes</Label>
                  <Textarea
                    id="review-notes"
                    placeholder="Add notes about your review decision..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    data-testid="input-review-notes"
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReview}
              disabled={!reviewStatus || reviewMutation.isPending}
              data-testid="button-submit-review"
            >
              {reviewMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Review"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
