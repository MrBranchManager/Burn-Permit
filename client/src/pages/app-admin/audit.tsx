import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Search, Filter, Calendar, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Navigation } from "@/components/navigation";
import { useAuth } from "@/hooks/use-auth";
import type { AuditLog } from "@shared/schema";
import { format } from "date-fns";

const actionConfig: Record<string, { label: string; className: string }> = {
  create: {
    label: "Create",
    className: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  },
  update: {
    label: "Update",
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  delete: {
    label: "Delete",
    className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
  approve: {
    label: "Approve",
    className: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  },
  deny: {
    label: "Deny",
    className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
  login: {
    label: "Login",
    className: "bg-muted text-muted-foreground",
  },
  logout: {
    label: "Logout",
    className: "bg-muted text-muted-foreground",
  },
};

const entityLabels: Record<string, string> = {
  permit: "Permit",
  zone: "Zone",
  user: "User",
  role: "Role",
  session: "Session",
};

export default function AuditLogsPage() {
  const { userRole } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [entityFilter, setEntityFilter] = useState<string>("all");

  const { data: logs, isLoading } = useQuery<AuditLog[]>({
    queryKey: ["/api/app-admin/audit-logs", { 
      action: actionFilter !== "all" ? actionFilter : undefined,
      entityType: entityFilter !== "all" ? entityFilter : undefined,
    }],
  });

  const filteredLogs = logs?.filter((log) => {
    const matchesSearch =
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">Audit Logs</h1>
          <p className="text-muted-foreground">
            Track all system activity and administrative actions
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-search-logs"
            />
          </div>
          
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-full sm:w-36" data-testid="select-action-filter">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="create">Create</SelectItem>
              <SelectItem value="update">Update</SelectItem>
              <SelectItem value="delete">Delete</SelectItem>
              <SelectItem value="approve">Approve</SelectItem>
              <SelectItem value="deny">Deny</SelectItem>
              <SelectItem value="login">Login</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={entityFilter} onValueChange={setEntityFilter}>
            <SelectTrigger className="w-full sm:w-36" data-testid="select-entity-filter">
              <SelectValue placeholder="Entity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Entities</SelectItem>
              <SelectItem value="permit">Permits</SelectItem>
              <SelectItem value="zone">Zones</SelectItem>
              <SelectItem value="user">Users</SelectItem>
              <SelectItem value="role">Roles</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-12 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredLogs && filteredLogs.length > 0 ? (
          <div className="space-y-3">
            {filteredLogs.map((log) => {
              const action = actionConfig[log.action] || {
                label: log.action,
                className: "bg-muted text-muted-foreground",
              };
              const entityLabel = entityLabels[log.entityType] || log.entityType;
              
              return (
                <Card key={log.id} data-testid={`audit-log-${log.id}`}>
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                          <Activity className="h-4 w-4 text-muted-foreground" />
                        </div>
                        
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className={action.className}>
                              {action.label}
                            </Badge>
                            <span className="text-sm font-medium">{entityLabel}</span>
                            {log.entityId && (
                              <span className="text-xs text-muted-foreground font-mono">
                                #{log.entityId.slice(0, 8)}
                              </span>
                            )}
                          </div>
                          
                          {log.details && (
                            <p className="text-sm text-muted-foreground">{log.details}</p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 text-xs text-muted-foreground sm:flex-shrink-0">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span className="font-mono">{log.userId.slice(0, 8)}</span>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>
                            {log.createdAt && format(new Date(log.createdAt), "MMM d, yyyy h:mm a")}
                          </span>
                        </div>
                        
                        {log.ipAddress && (
                          <span className="font-mono">{log.ipAddress}</span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-12 text-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Activity className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No Logs Found</h3>
              <p className="text-sm text-muted-foreground">
                {logs?.length === 0
                  ? "No activity has been logged yet."
                  : "No logs match your current filters."}
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
