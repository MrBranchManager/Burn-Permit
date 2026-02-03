import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Navigation } from "@/components/navigation";
import { useAuth } from "@/hooks/use-auth";
import { 
  LogIn, 
  MapPin, 
  FileText, 
  Shield, 
  Users, 
  Settings,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Flame,
  ClipboardList,
  UserCog,
  ScrollText,
  Key,
  Mail,
  Lock,
  Github
} from "lucide-react";
import { SiGoogle } from "react-icons/si";

export default function DocsPage() {
  const { userRole } = useAuth();
  
  return (
    <div className="min-h-screen bg-background">
      <Navigation userRole={userRole} />
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Documentation</h1>
          <p className="text-muted-foreground text-lg">
            Complete guide to using the Idaho Burn Permit Management System
          </p>
        </div>

        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-orange-500" />
                Overview
              </CardTitle>
              <CardDescription>
                What this application does and who it's for
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                The Idaho Burn Permit Management System is a comprehensive platform for managing 
                controlled burn permits across Idaho. It provides real-time burn status information, 
                online permit applications, and administrative tools for fire safety officials.
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg bg-muted">
                  <h4 className="font-semibold mb-2">Public Users</h4>
                  <p className="text-sm text-muted-foreground">
                    Check burn status, apply for permits, track applications
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted">
                  <h4 className="font-semibold mb-2">Burn Administrators</h4>
                  <p className="text-sm text-muted-foreground">
                    Manage zones, review and approve/deny permit applications
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted">
                  <h4 className="font-semibold mb-2">App Administrators</h4>
                  <p className="text-sm text-muted-foreground">
                    Manage user accounts and roles, view system audit logs
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LogIn className="h-5 w-5" />
                Getting Started
              </CardTitle>
              <CardDescription>
                How to create an account and sign in
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4 p-4 rounded-lg bg-muted">
                <p className="text-sm text-muted-foreground">
                  <strong>Sign in methods available:</strong> Email & Password, Google Sign In, or GitHub Sign In. 
                  Click the sections below for detailed instructions.
                </p>
              </div>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="signup">
                  <AccordionTrigger data-testid="accordion-signup">Creating an Account</AccordionTrigger>
                  <AccordionContent>
                    <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                      <li>Click the <strong>"Sign In"</strong> button in the top right corner</li>
                      <li>On the login page, click <strong>"Create an account"</strong> link</li>
                      <li>Fill in your details:
                        <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                          <li><strong>First Name</strong> and <strong>Last Name</strong> - Your full name</li>
                          <li><strong>Email</strong> - A valid email address (this will be your username)</li>
                          <li><strong>Password</strong> - Choose a secure password (minimum 8 characters)</li>
                        </ul>
                      </li>
                      <li>Click <strong>"Create Account"</strong> to register</li>
                      <li>You'll be automatically signed in and redirected to the home page</li>
                    </ol>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="signin">
                  <AccordionTrigger data-testid="accordion-signin">Signing In</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4">
                      <p className="text-muted-foreground">You can sign in using one of three methods:</p>
                      
                      <div className="space-y-3">
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-muted">
                          <Mail className="h-5 w-5 mt-0.5 text-primary" />
                          <div>
                            <h5 className="font-medium">Email & Password</h5>
                            <p className="text-sm text-muted-foreground">
                              Enter your registered email and password, then click "Sign In"
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-muted">
                          <SiGoogle className="h-5 w-5 mt-0.5 text-red-500" />
                          <div>
                            <h5 className="font-medium">Google Sign In</h5>
                            <p className="text-sm text-muted-foreground">
                              Click the "Google" button to sign in with your Google account. 
                              If this is your first time, an account will be created automatically.
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-muted">
                          <Github className="h-5 w-5 mt-0.5" />
                          <div>
                            <h5 className="font-medium">GitHub Sign In</h5>
                            <p className="text-sm text-muted-foreground">
                              Click the "GitHub" button to sign in with your GitHub account. 
                              If this is your first time, an account will be created automatically.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="forgot-password">
                  <AccordionTrigger data-testid="accordion-forgot-password">Forgot Password</AccordionTrigger>
                  <AccordionContent>
                    <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                      <li>On the login page, click <strong>"Forgot password?"</strong></li>
                      <li>Enter your registered email address</li>
                      <li>Click <strong>"Send Reset Link"</strong></li>
                      <li>Check your email for a password reset link (valid for 1 hour)</li>
                      <li>Click the link and enter your new password</li>
                      <li>Sign in with your new password</li>
                    </ol>
                    <p className="text-sm text-muted-foreground mt-3">
                      <strong>Note:</strong> If you signed up using Google or GitHub, you won't have a password. 
                      Use those providers to sign in instead.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="signout">
                  <AccordionTrigger data-testid="accordion-signout">Signing Out</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">
                      Click your profile picture in the navigation bar, then select <strong>"Log out"</strong> from 
                      the dropdown menu. You'll be signed out and returned to the home page.
                    </p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-500" />
                Checking Burn Status
              </CardTitle>
              <CardDescription>
                Find out if burning is allowed in your area
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  The burn status checker uses your location to determine current burning conditions 
                  based on weather data and administrative zone settings.
                </p>
                
                <h4 className="font-semibold">How to Check Status:</h4>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                  <li>Navigate to <strong>"Check Status"</strong> from the navigation menu</li>
                  <li>The system will automatically detect your location (if you allow it)</li>
                  <li>Alternatively, enter your address or ZIP code manually</li>
                  <li>Click <strong>"Check Status"</strong> to see the current burn conditions</li>
                </ol>

                <Separator />

                <h4 className="font-semibold">Understanding Status Types:</h4>
                <div className="grid gap-3 mt-2">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <Badge variant="outline" className="bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30">Allowed</Badge>
                      <p className="text-sm text-muted-foreground mt-1">
                        Burning is permitted. Weather conditions are safe and no restrictions are in place.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                    <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
                    <div>
                      <Badge variant="outline" className="bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30">Conditional</Badge>
                      <p className="text-sm text-muted-foreground mt-1">
                        Burning may be allowed with restrictions. Check specific conditions before proceeding.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                    <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
                    <div>
                      <Badge variant="outline" className="bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30">Restricted</Badge>
                      <p className="text-sm text-muted-foreground mt-1">
                        Burning is NOT allowed due to dangerous conditions or administrative restrictions.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-purple-500" />
                Applying for a Burn Permit
              </CardTitle>
              <CardDescription>
                Step-by-step guide to submitting a permit application
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  <strong>Note:</strong> You must be signed in to apply for a burn permit.
                </p>

                <h4 className="font-semibold">Application Steps:</h4>
                
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">1</div>
                    <div>
                      <h5 className="font-medium">Location Information</h5>
                      <p className="text-sm text-muted-foreground">
                        Enter the address where the burn will take place. Include street address, city, and ZIP code.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">2</div>
                    <div>
                      <h5 className="font-medium">Burn Details</h5>
                      <p className="text-sm text-muted-foreground">
                        Specify the type of burn (debris, agricultural, prescribed), estimated size in acres, 
                        proposed date and time, and materials to be burned.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">3</div>
                    <div>
                      <h5 className="font-medium">Review & Submit</h5>
                      <p className="text-sm text-muted-foreground">
                        Review all information for accuracy. Add any additional notes for the reviewing official. 
                        Submit your application for review.
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                <h4 className="font-semibold">Permit Status Types:</h4>
                <div className="grid gap-2 mt-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">Pending</Badge>
                    <span className="text-sm text-muted-foreground">Application submitted, awaiting review</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-green-500/20 text-green-700 dark:text-green-400">Approved</Badge>
                    <span className="text-sm text-muted-foreground">Permit granted - you may proceed with the burn</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-red-500/20 text-red-700 dark:text-red-400">Denied</Badge>
                    <span className="text-sm text-muted-foreground">Application rejected - see notes for reason</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-gray-500/20">Expired</Badge>
                    <span className="text-sm text-muted-foreground">Permit validity period has ended</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-indigo-500" />
                Viewing Your Permits
              </CardTitle>
              <CardDescription>
                Track and manage your permit applications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <h4 className="font-semibold">How to Access Your Permits:</h4>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                  <li>Sign in to your account using the <strong>"Sign In"</strong> button</li>
                  <li>Click on your profile picture in the top right corner</li>
                  <li>Select <strong>"My Permits"</strong> from the dropdown menu</li>
                  <li>View all your submitted permit applications</li>
                </ol>
                
                <Separator />

                <h4 className="font-semibold">What You Can Do:</h4>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li><strong>View status:</strong> See if your application is pending, approved, denied, or expired</li>
                  <li><strong>Read reviewer notes:</strong> Check any conditions or feedback from the reviewing official</li>
                  <li><strong>Download permit:</strong> Access your approved permit document with QR code for verification</li>
                  <li><strong>Submit completion report:</strong> After burning, report details for compliance tracking</li>
                  <li><strong>Track history:</strong> See all your past permit applications and their outcomes</li>
                </ul>

                <Separator />

                <h4 className="font-semibold">Understanding Your Permit Card:</h4>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li><strong>Permit Number:</strong> Unique identifier (format: BP-YYYY-XXXXXX)</li>
                  <li><strong>Burn Type:</strong> Type of burn approved (debris, agricultural, prescribed)</li>
                  <li><strong>Location:</strong> Address where burning is permitted</li>
                  <li><strong>Valid Period:</strong> Start and end dates when burning is allowed</li>
                  <li><strong>Acreage:</strong> Maximum size of the approved burn area</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Separator className="my-8" />

          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Shield className="h-6 w-6" />
            Administrator Features
          </h2>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-orange-500" />
                Burn Administrator Dashboard
              </CardTitle>
              <CardDescription>
                For fire officials and zone managers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Burn administrators have access to manage their assigned zones and review permit applications.
                </p>

                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="zone-management">
                    <AccordionTrigger data-testid="accordion-zone-management">Zone Management</AccordionTrigger>
                    <AccordionContent>
                      <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                        <li><strong>Create zones:</strong> Define geographic areas with name, ZIP codes, and weather thresholds</li>
                        <li><strong>Edit zones:</strong> Update zone boundaries, thresholds, and settings</li>
                        <li><strong>Set zone status:</strong> Change zone status to Allowed, Conditional, or Restricted</li>
                        <li><strong>Configure thresholds:</strong> Set wind speed and humidity limits that trigger automatic restrictions</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="permit-review">
                    <AccordionTrigger data-testid="accordion-permit-review">Permit Review</AccordionTrigger>
                    <AccordionContent>
                      <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                        <li><strong>View applications:</strong> See all pending permit applications in your jurisdiction</li>
                        <li><strong>Review details:</strong> Examine applicant information, burn location, and proposed materials</li>
                        <li><strong>Approve permits:</strong> Grant permission with optional conditions or notes</li>
                        <li><strong>Deny permits:</strong> Reject applications with required explanation</li>
                        <li><strong>Filter by status:</strong> View pending, approved, denied, or expired permits</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="compliance">
                    <AccordionTrigger data-testid="accordion-compliance">Compliance Tracking</AccordionTrigger>
                    <AccordionContent>
                      <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                        <li><strong>Review completion reports:</strong> Examine post-burn reports submitted by permit holders</li>
                        <li><strong>Verify compliance:</strong> Check if burns were conducted according to permit terms</li>
                        <li><strong>Score compliance:</strong> Assign compliance scores for regulatory tracking</li>
                        <li><strong>View statistics:</strong> Monitor overall compliance rates and trends</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCog className="h-5 w-5 text-blue-500" />
                App Administrator Dashboard
              </CardTitle>
              <CardDescription>
                For system administrators
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  App administrators manage user accounts, assign roles, and monitor system activity.
                </p>

                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="user-management">
                    <AccordionTrigger data-testid="accordion-user-management">User Management</AccordionTrigger>
                    <AccordionContent>
                      <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                        <li><strong>View users:</strong> See all registered users in the system</li>
                        <li><strong>Create users:</strong> Add new user accounts with auto-generated passwords</li>
                        <li><strong>Bulk import:</strong> Create multiple users at once via CSV import</li>
                        <li><strong>Assign roles:</strong> Promote users to Burn Admin or App Admin</li>
                        <li><strong>Assign jurisdictions:</strong> Link burn admins to specific zones</li>
                        <li><strong>Remove roles:</strong> Revoke administrative privileges</li>
                        <li><strong>Filter by role:</strong> View only public users, burn admins, or app admins</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="audit-logs">
                    <AccordionTrigger data-testid="accordion-audit-logs">Audit Logs</AccordionTrigger>
                    <AccordionContent>
                      <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                        <li><strong>Activity tracking:</strong> View all system actions with timestamps</li>
                        <li><strong>User actions:</strong> See who performed each action</li>
                        <li><strong>Filter by action:</strong> View create, update, delete, approve, deny, or login events</li>
                        <li><strong>Filter by entity:</strong> Filter logs by permits, zones, users, or roles</li>
                        <li><strong>IP tracking:</strong> View IP addresses for security auditing</li>
                        <li><strong>Compliance:</strong> Maintain records for regulatory requirements</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="api-routes">
                    <AccordionTrigger data-testid="accordion-api-routes">API Routes (Developer)</AccordionTrigger>
                    <AccordionContent>
                      <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                        <li><strong>View all endpoints:</strong> See all available API routes in the system</li>
                        <li><strong>Authentication details:</strong> Understand which endpoints require authentication</li>
                        <li><strong>Role requirements:</strong> See which roles can access each endpoint</li>
                        <li><strong>Request/response details:</strong> Technical documentation for integration</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5 text-amber-500" />
                Demo Accounts
              </CardTitle>
              <CardDescription>
                Pre-configured test accounts for exploring the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  The following demo accounts are available for testing each user role:
                </p>
                
                <div className="grid gap-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted">
                    <Badge variant="outline">Public</Badge>
                    <div className="font-mono text-sm">
                      <p>Email: <strong>public@demo.com</strong></p>
                      <p>Password: <strong>PublicUser123!</strong></p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <Badge variant="outline" className="bg-blue-500/20 text-blue-700 dark:text-blue-400">Burn Admin</Badge>
                    <div className="font-mono text-sm">
                      <p>Email: <strong>burnadmin@demo.com</strong></p>
                      <p>Password: <strong>BurnAdmin123!</strong></p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                    <Badge variant="outline" className="bg-purple-500/20 text-purple-700 dark:text-purple-400">App Admin</Badge>
                    <div className="font-mono text-sm">
                      <p>Email: <strong>appadmin@demo.com</strong></p>
                      <p>Password: <strong>AppAdmin123!</strong></p>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">
                  <strong>Note:</strong> These accounts are for demonstration purposes. In a production environment, 
                  you would create your own accounts and have administrators assign appropriate roles.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScrollText className="h-5 w-5" />
                Frequently Asked Questions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger data-testid="accordion-faq-1">Do I need a permit to burn on my property?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">
                      In most Idaho jurisdictions, you need a burn permit for open burning, including 
                      debris burning, agricultural burning, and prescribed burns. Check with your local 
                      fire department for specific requirements in your area.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-2">
                  <AccordionTrigger data-testid="accordion-faq-2">How long does permit approval take?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">
                      Processing times vary by jurisdiction and application complexity. Most routine 
                      applications are reviewed within 2-5 business days. Complex or large-scale burns 
                      may require additional review time.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-3">
                  <AccordionTrigger data-testid="accordion-faq-3">What happens if conditions change after my permit is approved?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">
                      Always check the current burn status before proceeding, even with an approved permit. 
                      Weather conditions or emergency restrictions may prohibit burning regardless of permit 
                      status. Your permit becomes invalid during restricted periods.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-4">
                  <AccordionTrigger data-testid="accordion-faq-4">How do I become an administrator?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">
                      Administrator access is granted by existing App Administrators to verified fire 
                      officials and authorized personnel. Contact your fire department or agency's 
                      system administrator to request access.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-5">
                  <AccordionTrigger data-testid="accordion-faq-5">Can I use Google or GitHub to sign in if I already have an email account?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">
                      Yes! If your Google or GitHub email matches an existing account, signing in with 
                      those providers will link them to your existing account. You can then use either 
                      method to sign in.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="faq-6">
                  <AccordionTrigger data-testid="accordion-faq-6">What is a completion report?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">
                      After completing an approved burn, you should submit a completion report detailing 
                      the actual burn date, conditions, any issues encountered, and whether the fire was 
                      properly contained. This helps administrators track compliance and improve the 
                      permitting process.
                    </p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <div className="text-center text-muted-foreground text-sm py-8">
            <p>Need additional help? Contact your local fire department or system administrator.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
