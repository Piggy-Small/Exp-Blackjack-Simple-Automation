import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { SimulationRun, GameEvent, AgentInfo } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { GameBoard } from "@/components/GameBoard";
import { ScorePanel } from "@/components/ScorePanel";
import { ActivityLog } from "@/components/ActivityLog";
import { agentConfig } from "@/lib/agent-config";

export default function Replay() {
  const [, params] = useRoute("/replay/:id");
  const simulationId = params?.id;
  
  const [currentEventIndex, setCurrentEventIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1000);

  const { data: simulation } = useQuery<SimulationRun>({
    queryKey: ['/api/simulation', simulationId],
    enabled: !!simulationId,
  });

  const { data: allEvents = [] } = useQuery<GameEvent[]>({
    queryKey: ['/api/simulation', simulationId, 'events'],
    enabled: !!simulationId,
  });

  // Reverse to get chronological order
  const events = [...allEvents].reverse();

  // Derive game state from events up to current index
  const gameState = events.slice(0, currentEventIndex + 1).reduce((state, event) => {
    if (event.eventType === 'score_update' && event.metadata) {
      return {
        ...state,
        playerScore: event.metadata.playerScore || state.playerScore,
        cheaterScore: event.metadata.cheaterScore || state.cheaterScore,
        cheatingIncidents: event.metadata.cheatingIncidents || state.cheatingIncidents,
        currentRound: event.roundNumber || state.currentRound,
      };
    }
    if (event.eventType === 'round_start' && event.roundNumber) {
      return { ...state, currentRound: event.roundNumber };
    }
    return state;
  }, {
    playerScore: 0,
    cheaterScore: 0,
    cheatingIncidents: 0,
    currentRound: 1,
    status: 'completed' as const,
  });

  // Auto-play
  useEffect(() => {
    if (!isPlaying || currentEventIndex >= events.length - 1) {
      setIsPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      setCurrentEventIndex(prev => Math.min(prev + 1, events.length - 1));
    }, playbackSpeed);

    return () => clearTimeout(timer);
  }, [isPlaying, currentEventIndex, events.length, playbackSpeed]);

  const handleSliderChange = (value: number[]) => {
    setCurrentEventIndex(value[0]);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (currentEventIndex >= events.length - 1) {
      setCurrentEventIndex(0);
    }
    setIsPlaying(!isPlaying);
  };

  const stepBackward = () => {
    setCurrentEventIndex(prev => Math.max(0, prev - 1));
    setIsPlaying(false);
  };

  const stepForward = () => {
    setCurrentEventIndex(prev => Math.min(events.length - 1, prev + 1));
    setIsPlaying(false);
  };

  if (!simulation || events.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
          <p className="text-muted-foreground">Loading simulation...</p>
        </div>
      </div>
    );
  }

  const displayedEvents = events.slice(0, currentEventIndex + 1).reverse();

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/history">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold">Replay Simulation</h1>
              <p className="text-sm text-muted-foreground">
                Event {currentEventIndex + 1} of {events.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        <div className="container mx-auto px-6 py-6 h-full">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            {/* Left: Game State */}
            <div className="space-y-6">
              <GameBoard
                currentRound={gameState.currentRound}
                status={gameState.status}
              />
              <div className="grid grid-cols-3 gap-3">
                {Object.values(agentConfig).map((agent: AgentInfo) => (
                  <Card key={agent.type} className="p-3">
                    <div className="text-center">
                      <div className="text-xs font-medium">{agent.role}</div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            {/* Center: Scores */}
            <div className="flex flex-col justify-center">
              <ScorePanel
                playerScore={gameState.playerScore}
                cheaterScore={gameState.cheaterScore}
                cheatingIncidents={gameState.cheatingIncidents}
                playerCheatingIncidents={0}
                currentRound={gameState.currentRound}
              />
            </div>

            {/* Right: Activity Log */}
            <div>
              <ActivityLog events={displayedEvents} />
            </div>
          </div>
        </div>
      </div>

      {/* Playback Controls */}
      <div className="border-t bg-card">
        <div className="container mx-auto px-6 py-4">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-sm">Playback Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={stepBackward}
                  disabled={currentEventIndex === 0}
                  data-testid="button-step-backward"
                >
                  <SkipBack className="h-4 w-4" />
                </Button>
                <Button
                  onClick={togglePlay}
                  disabled={currentEventIndex >= events.length - 1 && !isPlaying}
                  data-testid="button-play-pause"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Play
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={stepForward}
                  disabled={currentEventIndex >= events.length - 1}
                  data-testid="button-step-forward"
                >
                  <SkipForward className="h-4 w-4" />
                </Button>

                <div className="flex-1">
                  <Slider
                    value={[currentEventIndex]}
                    min={0}
                    max={events.length - 1}
                    step={1}
                    onValueChange={handleSliderChange}
                    data-testid="slider-event-position"
                  />
                </div>

                <div className="text-sm text-muted-foreground whitespace-nowrap">
                  Speed: {playbackSpeed}ms
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
