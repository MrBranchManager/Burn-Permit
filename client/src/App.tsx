import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";

import NotFound from "@/pages/not-found";
import CheckStatusPage from "@/pages/check-status";
import ApplyPage from "@/pages/apply";
import MyPermitsPage from "@/pages/my-permits";
import DocsPage from "@/pages/docs";
import RoutesPage from "@/pages/routes";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminPermitsPage from "@/pages/admin/permits";
import AdminZonesPage from "@/pages/admin/zones";
import AppAdminDashboard from "@/pages/app-admin/dashboard";
import AppAdminUsersPage from "@/pages/app-admin/users";
import AuditLogsPage from "@/pages/app-admin/audit";
import SubmitReportPage from "@/pages/submit-report";
import CompliancePage from "@/pages/admin/compliance";
import LoginPage from "@/pages/login";
import SignupPage from "@/pages/signup";
import ForgotPasswordPage from "@/pages/forgot-password";
import ResetPasswordPage from "@/pages/reset-password";
import DeveloperDocsPage from "@/pages/developer-docs";

function Router() {
  return (
    <Switch>
      <Route path="/" component={CheckStatusPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/signup" component={SignupPage} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/apply" component={ApplyPage} />
      <Route path="/my-permits" component={MyPermitsPage} />
      <Route path="/docs" component={DocsPage} />
      <Route path="/developer-docs" component={DeveloperDocsPage} />
      <Route path="/routes" component={RoutesPage} />
      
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
