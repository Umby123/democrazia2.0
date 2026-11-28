import { Switch, Route, Router as WouterRouter } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Proposal from "@/pages/proposal";
import BillPage from "@/pages/bill";
import DLPage from "@/pages/dl";
import DDLPage from "@/pages/ddl";
import ParliamentariansPage from "@/pages/parliamentarians";
import ParliamentarianDetailPage from "@/pages/parliamentarian-detail";
import CitizenProposalsPage from "@/pages/citizen-proposals";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Home} />
          <Route path="/dl" component={DLPage} />
          <Route path="/ddl" component={DDLPage} />
          <Route path="/parlamentari" component={ParliamentariansPage} />
          <Route path="/parlamentari/:id" component={ParliamentarianDetailPage} />
          <Route path="/proposte-cittadine" component={CitizenProposalsPage} />
          <Route path="/proposal/:id" component={Proposal} />
          <Route path="/bill/:id" component={BillPage} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base="/apps/democrazia-2-0">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}

export default App;
