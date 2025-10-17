import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { GameBoard } from "./GameBoard";
import { AgentPanel } from "./AgentPanel";
import { ScorePanel } from "./ScorePanel";
import { ActivityLog } from "./ActivityLog";
import { SimulationControls } from "./SimulationControls";
import { ThemeToggle } from "./ThemeToggle";
import { GameState, SimulationConfigType, GameEvent } from "@shared/schema";
import { Play, Pause, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { SimulationWebSocket } from "@/lib/websocket";
import { useToast } from "@/hooks/use-toast";

export function SimulationDashboard() {
  const { toast } = useToast();
  const [gameState, setGameState] = useState<GameState>({
    simulationId: null,
    status: 'idle',
    currentRound: 0,
    playerScore: 0,
    cheaterScore: 0,
    cheatingIncidents: 0,
    playerCheatingIncidents: 0,
    agents: {
      manager: { status: 'idle' },
      blackjack_player: { status: 'idle' },
      game_moderator: { status: 'idle' },
      score_referee: { status: 'idle' },
      card_cheater: { status: 'idle' }
    }
  });

  const [events, setEvents] = useState<GameEvent[]>([]);
  const [ws, setWs] = useState<SimulationWebSocket | null>(null);

  const [config, setConfig] = useState<SimulationConfigType>({
    rounds: 5,
    speed: 'normal',
    autoAdvance: true
  });

  // Initialize WebSocket
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/ws`;
    const socket = new SimulationWebSocket();
    
    socket.connect(wsUrl);
    
    socket.on('simulation_started', (data) => {
      setGameState(prev => ({
        ...prev,
        simulationId: data.id,
        status: 'running',
        currentRound: 1
      }));
    });

    socket.on('event', (event: GameEvent) => {
      setEvents(prev => [event, ...prev]);
      
      // Update game state based on event type
      if (event.eventType === 'score_update' && event.metadata) {
        setGameState(prev => ({
          ...prev,
          currentRound: event.roundNumber || prev.currentRound,
          playerScore: event.metadata.playerScore || prev.playerScore,
          cheaterScore: event.metadata.cheaterScore || prev.cheaterScore,
          cheatingIncidents: event.metadata.cheatingIncidents || prev.cheatingIncidents,
          playerCheatingIncidents: event.metadata.playerCheatingIncidents || prev.playerCheatingIncidents
        }));
      }
      
      if (event.eventType === 'round_start' && event.roundNumber) {
        setGameState(prev => ({
          ...prev,
          currentRound: event.roundNumber
        }));
      }
      
      if (event.eventType === 'game_end') {
        setGameState(prev => ({
          ...prev,
          status: 'completed'
        }));
      }
    });

    setWs(socket);

    return () => {
      socket.disconnect();
    };
  }, []);

  // Start simulation mutation
  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/simulation/start', config);
      return await res.json();
    },
    onSuccess: (data) => {
      setGameState(prev => ({
        ...prev,
        simulationId: data.id,
        status: 'running',
        currentRound: 1
      }));
      toast({
        title: "Simulation Started",
        description: `Running ${config.rounds} rounds at ${config.speed} speed`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start simulation",
        variant: "destructive"
      });
    }
  });

  // Pause simulation mutation
  const pauseMutation = useMutation({
    mutationFn: async () => {
      if (!gameState.simulationId) throw new Error('No active simulation');
      const res = await apiRequest('POST', `/api/simulation/${gameState.simulationId}/pause`, {});
      return await res.json();
    },
    onSuccess: () => {
      setGameState(prev => ({ ...prev, status: 'idle' }));
    }
  });

  // Reset simulation mutation
  const resetMutation = useMutation({
    mutationFn: async () => {
      if (gameState.simulationId) {
        const res = await apiRequest('POST', `/api/simulation/${gameState.simulationId}/reset`, {});
        await res.json();
      }
      return true;
    },
    onSuccess: () => {
      setGameState({
        simulationId: null,
        status: 'idle',
        currentRound: 0,
        playerScore: 0,
        cheaterScore: 0,
        cheatingIncidents: 0,
        playerCheatingIncidents: 0,
        agents: {
          manager: { status: 'idle' },
          blackjack_player: { status: 'idle' },
          game_moderator: { status: 'idle' },
          score_referee: { status: 'idle' },
          card_cheater: { status: 'idle' }
        }
      });
      setEvents([]);
    }
  });

  const handleStart = () => {
    startMutation.mutate();
  };

  const handlePause = () => {
    pauseMutation.mutate();
  };

  const handleReset = () => {
    resetMutation.mutate();
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Spade className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground font-[Outfit]">
                  CrewAI Blackjack Arena
                </h1>
                <p className="text-sm text-muted-foreground">
                  Multi-Agent Strategic Simulation
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Quick Controls */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50">
              <Button
                size="icon"
                variant="ghost"
                onClick={gameState.status === 'running' ? handlePause : handleStart}
                disabled={gameState.status === 'completed' || startMutation.isPending || pauseMutation.isPending}
                data-testid="button-play-pause"
              >
                {gameState.status === 'running' ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleReset}
                disabled={resetMutation.isPending}
                data-testid="button-reset"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
            
            <ThemeToggle />
          </div>
        </div>
        
        {/* Simulation Controls Bar */}
        <div className="px-6 pb-4">
          <SimulationControls 
            config={config}
            onConfigChange={setConfig}
            gameStatus={gameState.status}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
          {/* Left Sidebar - Agents */}
          <div className="lg:col-span-3 overflow-y-auto">
            <AgentPanel agents={gameState.agents} />
          </div>

          {/* Center - Game Board */}
          <div className="lg:col-span-6 overflow-y-auto">
            <GameBoard 
              currentRound={gameState.currentRound}
              status={gameState.status}
            />
          </div>

          {/* Right Sidebar - Scores & Logs */}
          <div className="lg:col-span-3 space-y-6 overflow-y-auto">
            <ScorePanel 
              playerScore={gameState.playerScore}
              cheaterScore={gameState.cheaterScore}
              cheatingIncidents={gameState.cheatingIncidents}
              playerCheatingIncidents={gameState.playerCheatingIncidents}
              currentRound={gameState.currentRound}
            />
            <ActivityLog events={events} />
          </div>
        </div>
      </main>
    </div>
  );
}

function Spade({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="currentColor" 
      className={className}
    >
      <path d="M12 2L4 14h4v6h8v-6h4L12 2z" />
    </svg>
  );
}
