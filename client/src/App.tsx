import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "./lib/protected-route";
import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";
import Dashboard from "@/pages/dashboard";
import NotFound from "@/pages/not-found";

// Admin pages
import Consultants from "@/pages/admin/consultants";
import Masters from "@/pages/admin/masters";

// OPD pages
import AddOPD from "@/pages/opd/add-opd";
import OPDReport from "@/pages/opd/opd-report";

// IPD pages
import AddIPD from "@/pages/ipd/add-ipd";
import IPDReport from "@/pages/ipd/ipd-report";

// Stock pages
import StockManagement from "@/pages/stock/stock-management";

// Billing pages
import Billing from "@/pages/billing/billing";
import BalanceSheet from "@/pages/billing/balance-sheet";

// Scheduled Procedures
import ScheduledProcedures from "@/pages/scheduled-procedures";
import AppointmentsPage from "@/pages/appointments";
import PatientFollowup from "@/pages/patient-followup";

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/auth" component={AuthPage} />
      <ProtectedRoute path="/dashboard" component={Dashboard} />
      
      {/* Admin Routes */}
      <ProtectedRoute path="/admin/consultants" component={Consultants} />
      <ProtectedRoute path="/admin/masters" component={Masters} />
      
      {/* OPD Routes */}
      <ProtectedRoute path="/opd/add" component={AddOPD} />
      <ProtectedRoute path="/opd/report" component={OPDReport} />
      
      {/* IPD Routes */}
      <ProtectedRoute path="/ipd/add" component={AddIPD} />
      <ProtectedRoute path="/ipd/report" component={IPDReport} />
      
      {/* Stock Routes */}
      <ProtectedRoute path="/stock/management" component={StockManagement} />
      
      {/* Billing Routes */}
      <ProtectedRoute path="/billing/bills" component={Billing} />
      <ProtectedRoute path="/billing/balance-sheet" component={BalanceSheet} />
      
      {/* Scheduled Procedures */}
      <ProtectedRoute path="/scheduled-procedures" component={ScheduledProcedures} />
      
      {/* Appointments */}
      <ProtectedRoute path="/appointments" component={AppointmentsPage} />
      
      {/* Patient Follow-up */}
      <ProtectedRoute path="/patient-followup" component={PatientFollowup} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
