import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";

import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import CheckStatusPage from "@/pages/check-status";
import ApplyPage from "@/pages/apply";
import MyPermitsPage from "@/pages/my-permits";
import DocsPage from "@/pages/docs";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminPermitsPage from "@/pages/admin/permits";
import AdminZonesPage from "@/pages/admin/zones";
import AppAdminDashboard from "@/pages/app-admin/dashboard";
import AppAdminUsersPage from "@/pages/app-admin/users";
import AuditLogsPage from "@/pages/app-admin/audit";
import SubmitReportPage from "@/pages/submit-report";
import CompliancePage from "@/pages/admin/compliance";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/check-status" component={CheckStatusPage} />
      <Route path="/apply" component={ApplyPage} />
      <Route path="/my-permits" component={MyPermitsPage} />
      <Route path="/docs" component={DocsPage} />
      
      <Route path="/submit-report/:permitId" component={SubmitReportPage} />
      
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/permits" component={AdminPermitsPage} />
      <Route path="/admin/zones" component={AdminZonesPage} />
      <Route path="/admin/compliance" component={CompliancePage} />
      
      <Route path="/app-admin/dashboard" component={AppAdminDashboard} />
      <Route path="/app-admin/users" component={AppAdminUsersPage} />
      <Route path="/app-admin/audit" component={AuditLogsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="burn-permit-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
