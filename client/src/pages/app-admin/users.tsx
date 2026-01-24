import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, 
  Search, 
  Plus, 
  Shield, 
  User as UserIcon, 
  Settings,
  Loader2,
  Trash2,
  MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Navigation } from "@/components/navigation";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import type { User, UserRole, BurnZone } from "@shared/schema";
import { format } from "date-fns";

interface UserWithRole extends User {
  role?: UserRole;
}

const roleConfig = {
  public: {
    label: "Public User",
    icon: UserIcon,
    className: "bg-muted text-muted-foreground",
  },
  burn_admin: {
    label: "Burn Admin",
    icon: Shield,
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  app_admin: {
    label: "App Admin",
    icon: Settings,
    className: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
};

export default function AppAdminUsersPage() {
  const { toast } = useToast();
  const { userRole } = useAuth();
  const queryClientInstance = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserWithRole | null>(null);
  
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<"burn_admin" | "app_admin">("burn_admin");
  const [newAdminJurisdiction, setNewAdminJurisdiction] = useState<string>("");

  const { data: users, isLoading } = useQuery<UserWithRole[]>({
    queryKey: ["/api/app-admin/users", { role: roleFilter !== "all" ? roleFilter : undefined }],
  });

  const { data: zones } = useQuery<BurnZone[]>({
    queryKey: ["/api/admin/zones"],
  });

  const addAdminMutation = useMutation({
    mutationFn: async (data: { email: string; role: string; jurisdictionId?: string }) => {
      return apiRequest("POST", "/api/app-admin/users/add-admin", data);
    },
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/users"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/stats"] });
      toast({
        title: "Admin Added",
        description: "The user has been granted admin privileges.",
      });
      setIsAddDialogOpen(false);
      resetAddForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Add Admin",
        description: error.message || "Unable to add admin privileges.",
        variant: "destructive",
      });
    },
  });

  const removeRoleMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest("DELETE", `/api/app-admin/users/${userId}/role`);
    },
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/users"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/stats"] });
      toast({
        title: "Role Removed",
        description: "Admin privileges have been revoked.",
      });
      setUserToDelete(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Remove Role",
        description: error.message || "Unable to remove admin privileges.",
        variant: "destructive",
      });
    },
  });

  const resetAddForm = () => {
    setNewAdminEmail("");
    setNewAdminRole("burn_admin");
    setNewAdminJurisdiction("");
  };

  const handleAddAdmin = () => {
    addAdminMutation.mutate({
      email: newAdminEmail,
      role: newAdminRole,
      jurisdictionId: newAdminRole === "burn_admin" ? newAdminJurisdiction : undefined,
    });
  };

  const filteredUsers = users?.filter((user) => {
    const matchesSearch =
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const getUserInitials = (user: UserWithRole) => {
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last).toUpperCase() || user.email?.[0]?.toUpperCase() || "U";
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <main className="container px-4 md:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">User Management</h1>
            <p className="text-muted-foreground">
              Manage user accounts and admin privileges
            </p>
          </div>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-add-admin">
                <Plus className="h-4 w-4" />
                Add Admin
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Administrator</DialogTitle>
                <DialogDescription>
                  Grant admin privileges to an existing user by their email address.
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="email">User Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="user@example.com"
                    data-testid="input-admin-email"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="role">Admin Role</Label>
                  <Select value={newAdminRole} onValueChange={(v: "burn_admin" | "app_admin") => setNewAdminRole(v)}>
                    <SelectTrigger data-testid="select-admin-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="burn_admin">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          Burn Admin
                        </div>
                      </SelectItem>
                      <SelectItem value="app_admin">
                        <div className="flex items-center gap-2">
                          <Settings className="h-4 w-4" />
                          App Admin
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {newAdminRole === "burn_admin" && zones && zones.length > 0 && (
                  <div className="space-y-2">
                    <Label htmlFor="jurisdiction">Jurisdiction (Optional)</Label>
                    <Select value={newAdminJurisdiction} onValueChange={setNewAdminJurisdiction}>
                      <SelectTrigger data-testid="select-jurisdiction">
                        <SelectValue placeholder="Select a zone..." />
                      </SelectTrigger>
                      <SelectContent>
                        {zones.map((zone) => (
                          <SelectItem key={zone.id} value={zone.id}>
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {zone.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddAdmin}
                  disabled={!newAdminEmail.trim() || addAdminMutation.isPending}
                  data-testid="button-confirm-add-admin"
                >
                  {addAdminMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    "Add Admin"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-search-users"
            />
          </div>
          
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-full sm:w-40" data-testid="select-role-filter">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="public">Public Users</SelectItem>
              <SelectItem value="burn_admin">Burn Admins</SelectItem>
              <SelectItem value="app_admin">App Admins</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-16 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredUsers && filteredUsers.length > 0 ? (
          <div className="space-y-3">
            {filteredUsers.map((user) => {
              const role = user.role?.role || "public";
              const config = roleConfig[role as keyof typeof roleConfig];
              const RoleIcon = config.icon;
              
              return (
                <Card key={user.id} data-testid={`user-row-${user.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <Avatar>
                          <AvatarImage src={user.profileImageUrl || undefined} />
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {getUserInitials(user)}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div>
                          <p className="font-medium">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={config.className}>
                          <RoleIcon className="h-3 w-3 mr-1" />
                          {config.label}
                        </Badge>
                        
                        {user.createdAt && (
                          <span className="text-xs text-muted-foreground hidden md:block">
                            Joined {format(new Date(user.createdAt), "MMM d, yyyy")}
                          </span>
                        )}
                        
                        {role !== "public" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => setUserToDelete(user)}
                            data-testid={`button-remove-role-${user.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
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
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No Users Found</h3>
              <p className="text-sm text-muted-foreground">
                {users?.length === 0
                  ? "No users have registered yet."
                  : "No users match your current filters."}
              </p>
            </CardContent>
          </Card>
        )}
      </main>

      <AlertDialog open={!!userToDelete} onOpenChange={() => setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Admin Privileges</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove admin privileges from{" "}
              <strong>{userToDelete?.firstName} {userToDelete?.lastName}</strong>?
              They will no longer be able to access admin features.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => userToDelete && removeRoleMutation.mutate(userToDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removeRoleMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Removing...
                </>
              ) : (
                "Remove Privileges"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
