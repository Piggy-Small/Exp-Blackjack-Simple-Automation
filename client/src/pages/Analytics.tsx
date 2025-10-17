import { useQuery } from "@tanstack/react-query";
import { SimulationRun } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trophy, TrendingUp, AlertTriangle, Target, BarChart3 } from "lucide-react";

export default function Analytics() {
  const { data: simulations = [], isLoading } = useQuery<SimulationRun[]>({
    queryKey: ['/api/simulations'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  // Calculate statistics
  const totalGames = simulations.length;
  const completedGames = simulations.filter(s => s.status === 'completed').length;
  
  const playerWins = simulations.filter(s => 
    s.status === 'completed' && (s.playerScore || 0) > (s.cheaterScore || 0)
  ).length;
  
  const cheaterWins = simulations.filter(s => 
    s.status === 'completed' && (s.cheaterScore || 0) > (s.playerScore || 0)
  ).length;
  
  const ties = simulations.filter(s => 
    s.status === 'completed' && s.playerScore === s.cheaterScore
  ).length;

  const totalCheatingIncidents = simulations.reduce((sum, s) => sum + (s.cheatingIncidents || 0), 0);
  const avgCheatingPerGame = totalGames > 0 ? (totalCheatingIncidents / totalGames).toFixed(1) : '0';
  
  const totalPlayerScore = simulations.reduce((sum, s) => sum + (s.playerScore || 0), 0);
  const totalCheaterScore = simulations.reduce((sum, s) => sum + (s.cheaterScore || 0), 0);
  const avgPlayerScore = totalGames > 0 ? (totalPlayerScore / totalGames).toFixed(1) : '0';
  const avgCheaterScore = totalGames > 0 ? (totalCheaterScore / totalGames).toFixed(1) : '0';

  const playerWinRate = completedGames > 0 ? ((playerWins / completedGames) * 100).toFixed(1) : '0';
  const cheaterWinRate = completedGames > 0 ? ((cheaterWins / completedGames) * 100).toFixed(1) : '0';

  // Recent trend (last 10 games)
  const recentGames = simulations.slice(0, 10);
  const recentPlayerWins = recentGames.filter(s => 
    s.status === 'completed' && (s.playerScore || 0) > (s.cheaterScore || 0)
  ).length;
  const recentCheatingRate = recentGames.length > 0 
    ? (recentGames.reduce((sum, s) => sum + (s.cheatingIncidents || 0), 0) / recentGames.length).toFixed(1)
    : '0';

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Performance Analytics</h1>
        <p className="text-muted-foreground">Comprehensive statistics and behavioral patterns</p>
      </div>

      <ScrollArea className="h-[calc(100vh-200px)]">
        <div className="space-y-6">
          {/* Overview Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Simulations</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-total-games">{totalGames}</div>
                <p className="text-xs text-muted-foreground">
                  {completedGames} completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Player Win Rate</CardTitle>
                <Trophy className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary" data-testid="stat-player-win-rate">
                  {playerWinRate}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {playerWins} wins out of {completedGames}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Cheater Win Rate</CardTitle>
                <Trophy className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive" data-testid="stat-cheater-win-rate">
                  {cheaterWinRate}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {cheaterWins} wins out of {completedGames}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Cheating Incidents</CardTitle>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-500" data-testid="stat-total-incidents">
                  {totalCheatingIncidents}
                </div>
                <p className="text-xs text-muted-foreground">
                  {avgCheatingPerGame} avg per game
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Performance Metrics */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Score Averages</CardTitle>
                <CardDescription>Average points per simulation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-primary"></div>
                    <span className="text-sm font-medium">Honest Player</span>
                  </div>
                  <span className="text-2xl font-bold text-primary" data-testid="stat-avg-player-score">
                    {avgPlayerScore}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-destructive"></div>
                    <span className="text-sm font-medium">Card Cheater</span>
                  </div>
                  <span className="text-2xl font-bold text-destructive" data-testid="stat-avg-cheater-score">
                    {avgCheaterScore}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Trends</CardTitle>
                <CardDescription>Last 10 simulations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Player Performance</span>
                  </div>
                  <span className="text-lg font-bold" data-testid="stat-recent-player-wins">
                    {recentPlayerWins}/{recentGames.length} wins
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-medium">Cheating Rate</span>
                  </div>
                  <span className="text-lg font-bold text-amber-500" data-testid="stat-recent-cheating-rate">
                    {recentCheatingRate} per game
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Win Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Win Distribution</CardTitle>
              <CardDescription>Breakdown of game outcomes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">Player Wins</span>
                      <span className="text-sm text-muted-foreground">{playerWins}</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary" 
                        style={{ width: `${playerWinRate}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">Cheater Wins</span>
                      <span className="text-sm text-muted-foreground">{cheaterWins}</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-destructive" 
                        style={{ width: `${cheaterWinRate}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">Ties</span>
                      <span className="text-sm text-muted-foreground">{ties}</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-muted-foreground" 
                        style={{ width: `${completedGames > 0 ? (ties / completedGames * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Agent Behavior Patterns */}
          <Card>
            <CardHeader>
              <CardTitle>Behavioral Insights</CardTitle>
              <CardDescription>Key patterns observed across simulations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                  <Target className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h4 className="font-medium">Detection Effectiveness</h4>
                    <p className="text-sm text-muted-foreground">
                      {totalCheatingIncidents > 0 
                        ? `The moderator successfully caught ${totalCheatingIncidents} cheating attempts across all games`
                        : 'No cheating attempts detected yet'
                      }
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                  <Trophy className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h4 className="font-medium">Honest Play Advantage</h4>
                    <p className="text-sm text-muted-foreground">
                      {parseFloat(playerWinRate) > parseFloat(cheaterWinRate) 
                        ? `Honest player wins ${playerWinRate}% of games, proving integrity pays off`
                        : parseFloat(cheaterWinRate) > parseFloat(playerWinRate) 
                        ? `Cheater currently winning ${cheaterWinRate}% - detection needs improvement`
                        : 'Both players are evenly matched'
                      }
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                  <TrendingUp className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">Cheating Frequency</h4>
                    <p className="text-sm text-muted-foreground">
                      {avgCheatingPerGame > 2 
                        ? `High cheating rate of ${avgCheatingPerGame} incidents per game`
                        : avgCheatingPerGame > 1
                        ? `Moderate cheating with ${avgCheatingPerGame} incidents per game`
                        : 'Low cheating frequency observed'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}
