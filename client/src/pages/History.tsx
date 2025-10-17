import { useQuery } from "@tanstack/react-query";
import { SimulationRun } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Play, Trophy, AlertTriangle, Clock, Download } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";

export default function History() {
  const { data: simulations = [], isLoading } = useQuery<SimulationRun[]>({
    queryKey: ['/api/simulations'],
  });

  const exportToJSON = () => {
    const dataStr = JSON.stringify(simulations, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `simulations-${format(new Date(), 'yyyy-MM-dd')}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const exportToCSV = () => {
    const headers = ['ID', 'Date', 'Time', 'Status', 'Rounds', 'Player Score', 'Cheater Score', 'Incidents'];
    const rows = simulations.map(sim => [
      sim.id,
      format(new Date(sim.startedAt), 'yyyy-MM-dd'),
      format(new Date(sim.startedAt), 'HH:mm:ss'),
      sim.status,
      sim.totalRounds || 0,
      sim.playerScore || 0,
      sim.cheaterScore || 0,
      sim.cheatingIncidents || 0
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent);
    const exportFileDefaultName = `simulations-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
          <p className="text-muted-foreground">Loading simulation history...</p>
        </div>
      </div>
    );
  }

  if (!simulations || simulations.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Trophy className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No Simulations Yet</h3>
          <p className="text-muted-foreground mb-4">Run your first simulation to see it here</p>
          <Link href="/">
            <Button data-testid="button-start-simulation">Start Simulation</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Simulation History</h1>
          <p className="text-muted-foreground">Review and replay past blackjack simulations</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToJSON} data-testid="button-export-json">
            <Download className="h-4 w-4 mr-2" />
            Export JSON
          </Button>
          <Button variant="outline" onClick={exportToCSV} data-testid="button-export-csv">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-200px)]">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {simulations.map((sim) => (
            <Card key={sim.id} className="hover-elevate" data-testid={`card-simulation-${sim.id}`}>
              <CardHeader className="space-y-0 pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">
                    {format(new Date(sim.startedAt), 'MMM d, yyyy')}
                  </CardTitle>
                  <Badge 
                    variant={sim.status === 'completed' ? 'default' : sim.status === 'running' ? 'secondary' : 'outline'}
                    data-testid={`badge-status-${sim.id}`}
                  >
                    {sim.status}
                  </Badge>
                </div>
                <CardDescription className="flex items-center gap-1 text-xs">
                  <Clock className="h-3 w-3" />
                  {format(new Date(sim.startedAt), 'h:mm a')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="text-center flex-1">
                      <div className="text-2xl font-bold text-primary" data-testid={`text-player-score-${sim.id}`}>
                        {sim.playerScore}
                      </div>
                      <div className="text-xs text-muted-foreground">Player</div>
                    </div>
                    <div className="text-muted-foreground">vs</div>
                    <div className="text-center flex-1">
                      <div className="text-2xl font-bold text-destructive" data-testid={`text-cheater-score-${sim.id}`}>
                        {sim.cheaterScore}
                      </div>
                      <div className="text-xs text-muted-foreground">Cheater</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      <span className="text-muted-foreground" data-testid={`text-incidents-${sim.id}`}>
                        {sim.cheatingIncidents} incidents
                      </span>
                    </div>
                    <span className="text-muted-foreground" data-testid={`text-rounds-${sim.id}`}>
                      {sim.totalRounds} rounds
                    </span>
                  </div>

                  <Link href={`/replay/${sim.id}`}>
                    <Button 
                      className="w-full" 
                      variant="outline"
                      data-testid={`button-replay-${sim.id}`}
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Replay Simulation
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
