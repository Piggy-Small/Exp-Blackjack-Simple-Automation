import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import Dashboard from "@/pages/Dashboard";
import History from "@/pages/History";
import Analytics from "@/pages/Analytics";
import Replay from "@/pages/Replay";
import NotFound from "@/pages/not-found";
import { Play, History as HistoryIcon, BarChart3 } from "lucide-react";

function Router() {
  const [location] = useLocation();
  const isReplayPage = location.startsWith('/replay/');
  
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      {!isReplayPage && (
        <header className="border-b bg-card">
          <div className="container mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold">CrewAI Blackjack</h1>
              <nav className="flex gap-2">
                <Link href="/">
                  <Button 
                    variant={location === '/' ? 'default' : 'ghost'} 
                    size="sm"
                    data-testid="nav-simulation"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Simulation
                  </Button>
                </Link>
                <Link href="/history">
                  <Button 
                    variant={location === '/history' ? 'default' : 'ghost'} 
                    size="sm"
                    data-testid="nav-history"
                  >
                    <HistoryIcon className="h-4 w-4 mr-2" />
                    History
                  </Button>
                </Link>
                <Link href="/analytics">
                  <Button 
                    variant={location === '/analytics' ? 'default' : 'ghost'} 
                    size="sm"
                    data-testid="nav-analytics"
                  >
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Analytics
                  </Button>
                </Link>
              </nav>
            </div>
            <ThemeToggle />
          </div>
        </header>
      )}
      
      <main className="flex-1">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/history" component={History} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/replay/:id" component={Replay} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
