import { Link, useLocation } from "wouter";
import { Flame, Map, FileText, Users, Settings, LogOut, Menu, X, BookOpen, ClipboardCheck, Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "./theme-toggle";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

interface NavigationProps {
  userRole?: "public" | "burn_admin" | "app_admin";
}

export function Navigation({ userRole = "public" }: NavigationProps) {
  const [location] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const publicLinks = [
    { href: "/", label: "Check Status", icon: Map },
    { href: "/apply", label: "Apply for Permit", icon: FileText },
    { href: "/docs", label: "Help", icon: BookOpen },
  ];

  const burnAdminLinks = [
    { href: "/admin/dashboard", label: "Burn Dashboard", icon: Flame },
    { href: "/admin/zones", label: "Zones", icon: Map },
    { href: "/admin/permits", label: "Permits", icon: FileText },
    { href: "/admin/compliance", label: "Compliance", icon: ClipboardCheck },
  ];

  const appAdminLinks = [
    { href: "/app-admin/dashboard", label: "App Dashboard", icon: Settings },
    { href: "/app-admin/users", label: "Users", icon: Users },
    { href: "/app-admin/audit", label: "Audit Logs", icon: FileText },
    { href: "/routes", label: "API Routes", icon: Code },
  ];

  const getUserInitials = () => {
    if (!user) return "U";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last).toUpperCase() || user.email?.[0]?.toUpperCase() || "U";
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between gap-4 px-4 md:px-8">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
              <Flame className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="hidden font-semibold text-lg sm:inline-block">
              BurnPermit
            </span>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {publicLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location === link.href;
            return (
              <Link key={link.href} href={link.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className="gap-2"
                  data-testid={`nav-link-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Button>
              </Link>
            );
          })}
          
          {(userRole === "burn_admin" || userRole === "app_admin") && (
            <>
              <Separator orientation="vertical" className="h-6 mx-2" />
              {burnAdminLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location === link.href;
                return (
                  <Link key={link.href} href={link.href}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className="gap-2"
                      data-testid={`nav-link-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <Icon className="h-4 w-4" />
                      {link.label}
                    </Button>
                  </Link>
                );
              })}
            </>
          )}
          
          {userRole === "app_admin" && (
            <>
              <Separator orientation="vertical" className="h-6 mx-2" />
              {appAdminLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location === link.href;
                return (
                  <Link key={link.href} href={link.href}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className="gap-2"
                      data-testid={`nav-link-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <Icon className="h-4 w-4" />
                      {link.label}
                    </Button>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          
          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full" data-testid="button-user-menu">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={user.profileImageUrl || undefined} alt={user.firstName || "User"} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex items-center gap-2 p-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.profileImageUrl || undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-medium">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/my-permits" className="w-full cursor-pointer">
                    <FileText className="mr-2 h-4 w-4" />
                    My Permits
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/docs" className="w-full cursor-pointer">
                    <BookOpen className="mr-2 h-4 w-4" />
                    Help & Documentation
                  </Link>
                </DropdownMenuItem>
                
                {(userRole === "burn_admin" || userRole === "app_admin") && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">Burn Admin</DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/dashboard" className="w-full cursor-pointer">
                        <Flame className="mr-2 h-4 w-4" />
                        Burn Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/permits" className="w-full cursor-pointer">
                        <FileText className="mr-2 h-4 w-4" />
                        Manage Permits
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/zones" className="w-full cursor-pointer">
                        <Map className="mr-2 h-4 w-4" />
                        Manage Zones
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/compliance" className="w-full cursor-pointer">
                        <ClipboardCheck className="mr-2 h-4 w-4" />
                        Compliance
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                
                {userRole === "app_admin" && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">App Admin</DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link href="/app-admin/dashboard" className="w-full cursor-pointer">
                        <Settings className="mr-2 h-4 w-4" />
                        App Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/app-admin/users" className="w-full cursor-pointer">
                        <Users className="mr-2 h-4 w-4" />
                        Manage Users
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/app-admin/audit" className="w-full cursor-pointer">
                        <FileText className="mr-2 h-4 w-4" />
                        Audit Logs
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/routes" className="w-full cursor-pointer">
                        <Code className="mr-2 h-4 w-4" />
                        API Routes
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => logout()}
                  className="text-destructive focus:text-destructive cursor-pointer"
                  data-testid="button-logout"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link href="/login">
              <Button data-testid="button-login">Sign In</Button>
            </Link>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="button-mobile-menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-background">
          <nav className="flex flex-col p-4 gap-1">
            <p className="text-xs text-muted-foreground px-3 py-1">Public</p>
            {publicLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location === link.href;
              return (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant={isActive ? "secondary" : "ghost"}
                    className="w-full justify-start gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                    data-testid={`mobile-nav-link-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <Icon className="h-4 w-4" />
                    {link.label}
                  </Button>
                </Link>
              );
            })}
            
            {(userRole === "burn_admin" || userRole === "app_admin") && (
              <>
                <Separator className="my-2" />
                <p className="text-xs text-muted-foreground px-3 py-1">Burn Admin</p>
                {burnAdminLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = location === link.href;
                  return (
                    <Link key={link.href} href={link.href}>
                      <Button
                        variant={isActive ? "secondary" : "ghost"}
                        className="w-full justify-start gap-2"
                        onClick={() => setMobileMenuOpen(false)}
                        data-testid={`mobile-nav-link-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <Icon className="h-4 w-4" />
                        {link.label}
                      </Button>
                    </Link>
                  );
                })}
              </>
            )}
            
            {userRole === "app_admin" && (
              <>
                <Separator className="my-2" />
                <p className="text-xs text-muted-foreground px-3 py-1">App Admin</p>
                {appAdminLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = location === link.href;
                  return (
                    <Link key={link.href} href={link.href}>
                      <Button
                        variant={isActive ? "secondary" : "ghost"}
                        className="w-full justify-start gap-2"
                        onClick={() => setMobileMenuOpen(false)}
                        data-testid={`mobile-nav-link-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <Icon className="h-4 w-4" />
                        {link.label}
                      </Button>
                    </Link>
                  );
                })}
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
