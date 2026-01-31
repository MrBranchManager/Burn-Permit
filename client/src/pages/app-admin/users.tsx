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
  MapPin,
  Key,
  Upload,
  Download,
  Copy,
  Check,
  Eye,
  EyeOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Navigation } from "@/components/navigation";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import type { User, UserRole, BurnZone } from "@shared/schema";
import { format } from "date-fns";

interface UserWithRole extends User {
  role?: UserRole & { jurisdiction?: BurnZone };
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
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserWithRole | null>(null);
  const [showPasswords, setShowPasswords] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<{ email: string; password: string } | null>(null);
  
  // Create user form state
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserFirstName, setNewUserFirstName] = useState("");
  const [newUserLastName, setNewUserLastName] = useState("");
  const [newUserRole, setNewUserRole] = useState<"public" | "burn_admin" | "app_admin">("public");
  const [newUserJurisdiction, setNewUserJurisdiction] = useState<string>("");
  
  // Bulk create state
  const [bulkCsvData, setBulkCsvData] = useState("");
  const [bulkResults, setBulkResults] = useState<{ success: any[]; failed: any[] } | null>(null);

  const { data: users, isLoading } = useQuery<UserWithRole[]>({
    queryKey: ["/api/app-admin/users", { role: roleFilter !== "all" ? roleFilter : undefined }],
  });

  const { data: usersWithPasswords, isLoading: isLoadingPasswords } = useQuery<UserWithRole[]>({
    queryKey: ["/api/app-admin/users/with-passwords"],
    enabled: showPasswords,
  });

  const { data: zones } = useQuery<BurnZone[]>({
    queryKey: ["/api/admin/zones"],
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: { email: string; role: string; jurisdictionId?: string; firstName?: string; lastName?: string }) => {
      const response = await apiRequest("POST", "/api/app-admin/users/create", data);
      return response.json();
    },
    onSuccess: (data) => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/users"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/users/with-passwords"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/stats"] });
      setCreatedUser({ email: data.user.email, password: data.user.plaintextPassword });
      toast({
        title: "User Created",
        description: `User ${data.user.email} has been created successfully.`,
      });
      resetCreateForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Create User",
        description: error.message || "Unable to create user.",
        variant: "destructive",
      });
    },
  });

  const bulkCreateMutation = useMutation({
    mutationFn: async (users: any[]) => {
      const response = await apiRequest("POST", "/api/app-admin/users/bulk-create", { users });
      return response.json();
    },
    onSuccess: (data) => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/users"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/users/with-passwords"] });
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/stats"] });
      setBulkResults(data);
      toast({
        title: "Bulk Import Complete",
        description: `Created ${data.success.length} users. ${data.failed.length} failed.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Bulk Import Failed",
        description: error.message || "Unable to import users.",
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
      queryClientInstance.invalidateQueries({ queryKey: ["/api/app-admin/users/with-passwords"] });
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

  const resetCreateForm = () => {
    setNewUserEmail("");
    setNewUserFirstName("");
    setNewUserLastName("");
    setNewUserRole("public");
    setNewUserJurisdiction("");
  };

  const handleCreateUser = () => {
    createUserMutation.mutate({
      email: newUserEmail,
      role: newUserRole,
      jurisdictionId: newUserRole === "burn_admin" ? newUserJurisdiction : undefined,
      firstName: newUserFirstName || undefined,
      lastName: newUserLastName || undefined,
    });
  };

  const handleBulkCreate = () => {
    // Parse CSV data: email,role,jurisdictionId,firstName,lastName
    const lines = bulkCsvData.trim().split("\n").filter(line => line.trim());
    const users = lines.map(line => {
      const parts = line.split(",").map(p => p.trim());
      return {
        email: parts[0],
        role: parts[1] || "public",
        jurisdictionId: parts[2] || undefined,
        firstName: parts[3] || undefined,
        lastName: parts[4] || undefined,
      };
    });
    bulkCreateMutation.mutate(users);
  };

  const downloadCredentials = () => {
    if (!bulkResults?.success.length) return;
    const csv = "Email,Password,Role\n" + 
      bulkResults.success.map(u => `${u.email},${u.password},${u.role}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `user-credentials-${format(new Date(), "yyyy-MM-dd-HHmm")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredUsers = (showPasswords ? usersWithPasswords : users)?.filter((user) => {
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
              Create and manage user accounts
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setShowPasswords(!showPasswords)}
              className="gap-2"
              data-testid="button-toggle-passwords"
            >
              {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPasswords ? "Hide Passwords" : "Show Passwords"}
            </Button>
            
            <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2" data-testid="button-bulk-create">
                  <Upload className="h-4 w-4" />
                  Bulk Import
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Bulk Import Users</DialogTitle>
                  <DialogDescription>
                    Paste CSV data with one user per line: email,role,jurisdictionId,firstName,lastName
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>CSV Data</Label>
                    <Textarea
                      value={bulkCsvData}
                      onChange={(e) => setBulkCsvData(e.target.value)}
                      placeholder="user1@example.com,public,,John,Doe
user2@example.com,burn_admin,zone-id-here,Jane,Smith
user3@example.com,app_admin,,Admin,User"
                      rows={8}
                      className="font-mono text-sm"
                      data-testid="textarea-bulk-csv"
                    />
                    <p className="text-xs text-muted-foreground">
                      Roles: public, burn_admin, app_admin. JurisdictionId is only needed for burn_admin.
                    </p>
                  </div>
                  
                  {bulkResults && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">{bulkResults.success.length} Created</Badge>
                        {bulkResults.failed.length > 0 && (
                          <Badge variant="destructive">{bulkResults.failed.length} Failed</Badge>
                        )}
                        {bulkResults.success.length > 0 && (
                          <Button size="sm" variant="outline" onClick={downloadCredentials} className="gap-1">
                            <Download className="h-3 w-3" />
                            Download Credentials
                          </Button>
                        )}
                      </div>
                      
                      {bulkResults.failed.length > 0 && (
                        <div className="text-sm text-destructive">
                          Failed: {bulkResults.failed.map(f => `${f.email} (${f.reason})`).join(", ")}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setIsBulkDialogOpen(false); setBulkResults(null); setBulkCsvData(""); }}>
                    Close
                  </Button>
                  <Button
                    onClick={handleBulkCreate}
                    disabled={!bulkCsvData.trim() || bulkCreateMutation.isPending}
                    data-testid="button-confirm-bulk-create"
                  >
                    {bulkCreateMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      "Import Users"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={(open) => { setIsCreateDialogOpen(open); if (!open) setCreatedUser(null); }}>
              <DialogTrigger asChild>
                <Button className="gap-2" data-testid="button-create-user">
                  <Plus className="h-4 w-4" />
                  Create User
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New User</DialogTitle>
                  <DialogDescription>
                    Create a new user account with an auto-generated password.
                  </DialogDescription>
                </DialogHeader>
                
                {createdUser ? (
                  <div className="space-y-4 py-4">
                    <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                      <h4 className="font-medium text-green-700 dark:text-green-400 mb-2">User Created Successfully!</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-muted-foreground">Email:</span>
                          <code className="bg-muted px-2 py-1 rounded">{createdUser.email}</code>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-muted-foreground">Password:</span>
                          <code className="bg-muted px-2 py-1 rounded font-mono">{createdUser.password}</code>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => copyToClipboard(createdUser.password, "created-password")}
                            data-testid="button-copy-created-password"
                          >
                            {copiedId === "created-password" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Make sure to save this password - it will be shown in the users list when "Show Passwords" is enabled.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          value={newUserFirstName}
                          onChange={(e) => setNewUserFirstName(e.target.value)}
                          placeholder="John"
                          data-testid="input-user-firstname"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          value={newUserLastName}
                          onChange={(e) => setNewUserLastName(e.target.value)}
                          placeholder="Doe"
                          data-testid="input-user-lastname"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        placeholder="user@example.com"
                        data-testid="input-user-email"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="role">Role</Label>
                      <Select value={newUserRole} onValueChange={(v: "public" | "burn_admin" | "app_admin") => setNewUserRole(v)}>
                        <SelectTrigger data-testid="select-user-role">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">
                            <div className="flex flex-wrap items-center gap-2">
                              <UserIcon className="h-4 w-4" />
                              Public User
                            </div>
                          </SelectItem>
                          <SelectItem value="burn_admin">
                            <div className="flex flex-wrap items-center gap-2">
                              <Shield className="h-4 w-4" />
                              Burn Admin
                            </div>
                          </SelectItem>
                          <SelectItem value="app_admin">
                            <div className="flex flex-wrap items-center gap-2">
                              <Settings className="h-4 w-4" />
                              App Admin
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {newUserRole === "burn_admin" && zones && zones.length > 0 && (
                      <div className="space-y-2">
                        <Label htmlFor="jurisdiction">Jurisdiction</Label>
                        <Select value={newUserJurisdiction} onValueChange={setNewUserJurisdiction}>
                          <SelectTrigger data-testid="select-user-jurisdiction">
                            <SelectValue placeholder="Select a zone..." />
                          </SelectTrigger>
                          <SelectContent>
                            {zones.map((zone) => (
                              <SelectItem key={zone.id} value={zone.id}>
                                <div className="flex flex-wrap items-center gap-2">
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
                )}
                
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setIsCreateDialogOpen(false); setCreatedUser(null); resetCreateForm(); }}>
                    {createdUser ? "Close" : "Cancel"}
                  </Button>
                  {!createdUser && (
                    <Button
                      onClick={handleCreateUser}
                      disabled={!newUserEmail.trim() || createUserMutation.isPending}
                      data-testid="button-confirm-create-user"
                    >
                      {createUserMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create User"
                      )}
                    </Button>
                  )}
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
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

        {(isLoading || (showPasswords && isLoadingPasswords)) ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-16 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : showPasswords ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <Key className="h-5 w-5" />
                Users with Passwords (POC Mode)
              </CardTitle>
              <CardDescription>
                Passwords are visible for testing purposes only.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Password</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Jurisdiction</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers?.map((user) => {
                      const role = user.role?.role || "public";
                      const config = roleConfig[role as keyof typeof roleConfig];
                      
                      return (
                        <TableRow key={user.id} data-testid={`password-row-${user.id}`}>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={user.profileImageUrl || undefined} />
                                <AvatarFallback className="text-xs">{getUserInitials(user)}</AvatarFallback>
                              </Avatar>
                              <span className="font-medium">{user.firstName} {user.lastName}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">{user.email}</TableCell>
                          <TableCell>
                            {user.plaintextPassword ? (
                              <div className="flex flex-wrap items-center gap-1">
                                <code className="bg-muted px-2 py-1 rounded text-xs font-mono" data-testid={`password-value-${user.id}`}>
                                  {user.plaintextPassword}
                                </code>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6"
                                  onClick={() => copyToClipboard(user.plaintextPassword!, user.id)}
                                  data-testid={`button-copy-password-${user.id}`}
                                >
                                  {copiedId === user.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                </Button>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">Not set</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={config.className}>
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {user.role?.jurisdiction ? (
                              <span className="text-sm">{(user.role.jurisdiction as BurnZone).name}</span>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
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
                      <div className="flex flex-wrap items-center gap-4">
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
                      
                      <div className="flex flex-wrap items-center gap-3">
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
                  ? "No users have been created yet. Click 'Create User' to add one."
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
