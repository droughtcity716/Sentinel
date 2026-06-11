import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Cases from "@/pages/Cases";
import CaseDetail from "@/pages/CaseDetail";
import Claims from "@/pages/Claims";
import Employers from "@/pages/Employers";
import EmployerDetail from "@/pages/EmployerDetail";
import Policies from "@/pages/Policies";
import Reimbursements from "@/pages/Reimbursements";
import Renewals from "@/pages/Renewals";
import Reports from "@/pages/Reports";
import Search from "@/pages/Search";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/cases" component={Cases} />
        <Route path="/cases/:id" component={CaseDetail} />
        <Route path="/claims" component={Claims} />
        <Route path="/employers" component={Employers} />
        <Route path="/employers/:id" component={EmployerDetail} />
        <Route path="/policies" component={Policies} />
        <Route path="/reimbursements" component={Reimbursements} />
        <Route path="/renewals" component={Renewals} />
        <Route path="/reports" component={Reports} />
        <Route path="/search" component={Search} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
