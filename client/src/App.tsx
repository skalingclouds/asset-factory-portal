import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import ArtifactsList from "@/pages/ArtifactsList";
import ArtifactDetail from "@/pages/ArtifactDetail";
import RunsList from "@/pages/RunsList";
import RunDetail from "@/pages/RunDetail";
import ReviewsQueue from "@/pages/ReviewsQueue";
import NichesPage from "@/pages/Niches";
import MemoryViewer from "@/pages/MemoryViewer";
import NewRun from "@/pages/NewRun";
import NotFound from "@/pages/not-found";

function AppRouter() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/artifacts" component={ArtifactsList} />
        <Route path="/artifacts/:id" component={ArtifactDetail} />
        <Route path="/runs" component={RunsList} />
        <Route path="/runs/:id" component={RunDetail} />
        <Route path="/reviews" component={ReviewsQueue} />
        <Route path="/niches" component={NichesPage} />
        <Route path="/memory" component={MemoryViewer} />
        <Route path="/new-run" component={NewRun} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router hook={useHashLocation}>
          <AppRouter />
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
