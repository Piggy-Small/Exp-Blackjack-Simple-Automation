import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spade, Heart, Diamond, Club, Shield, Skull } from "lucide-react";

interface GameBoardProps {
  currentRound: number;
  status: 'idle' | 'running' | 'completed' | 'failed';
}

export function GameBoard({ currentRound, status }: GameBoardProps) {
  return (
    <div className="space-y-6">
      {/* Game Status Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold font-[Outfit]">Game Arena</h2>
          <p className="text-sm text-muted-foreground">
            {status === 'idle' && 'Ready to start simulation'}
            {status === 'running' && `Round ${currentRound} in progress`}
            {status === 'completed' && 'Simulation completed'}
            {status === 'failed' && 'Simulation failed'}
          </p>
        </div>
        
        {currentRound > 0 && (
          <Badge variant="outline" className="text-lg px-4 py-2 font-mono">
            Round {currentRound}
          </Badge>
        )}
      </div>

      {/* Main Game Board */}
      <Card className="relative overflow-hidden" data-testid="game-board">
        {/* Felt-like background pattern */}
        <div className="absolute inset-0 opacity-30 dark:opacity-20">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
        </div>

        <div className="relative p-8">
          {/* Player vs Cheater Split View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Blackjack Player Side */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg font-[Outfit]">Honest Player</h3>
                  <p className="text-xs text-muted-foreground">Professional Strategy</p>
                </div>
              </div>

              {/* Player's Hand */}
              <div className="flex flex-wrap gap-3" data-testid="player-hand">
                {status === 'idle' ? (
                  <div className="text-sm text-muted-foreground italic">
                    Awaiting game start...
                  </div>
                ) : (
                  <>
                    <PlayingCard suit="spade" value="A" />
                    <PlayingCard suit="heart" value="K" />
                  </>
                )}
              </div>

              {status !== 'idle' && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground mb-2">Current Strategy:</p>
                  <p className="text-sm">Playing by the rules, monitoring opponent</p>
                </div>
              )}
            </div>

            {/* VS Divider */}
            <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-muted/50 items-center justify-center border-2 border-border z-10">
              <span className="text-sm font-bold text-muted-foreground">VS</span>
            </div>

            {/* Card Cheater Side */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <Skull className="w-6 h-6 text-destructive" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg font-[Outfit]">Card Cheater</h3>
                  <p className="text-xs text-muted-foreground">Deceptive Tactics</p>
                </div>
              </div>

              {/* Cheater's Hand */}
              <div className="flex flex-wrap gap-3" data-testid="cheater-hand">
                {status === 'idle' ? (
                  <div className="text-sm text-muted-foreground italic">
                    Awaiting game start...
                  </div>
                ) : (
                  <>
                    <PlayingCard suit="diamond" value="Q" />
                    <PlayingCard suit="club" value="10" />
                  </>
                )}
              </div>

              {status !== 'idle' && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground mb-2">Current Strategy:</p>
                  <p className="text-sm">Attempting to gain unfair advantage</p>
                </div>
              )}
            </div>
          </div>

          {/* Round Summary */}
          {status === 'completed' && (
            <div className="mt-8 pt-8 border-t text-center">
              <Badge variant="outline" className="text-lg px-6 py-2">
                Game Completed
              </Badge>
            </div>
          )}
        </div>
      </Card>

      {/* Game Legend */}
      <Card className="p-4 bg-muted/30">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-4 h-4 text-primary" />
              <span className="font-medium">Honest Play</span>
            </div>
            <p className="text-xs text-muted-foreground">Following rules</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Skull className="w-4 h-4 text-destructive" />
              <span className="font-medium">Cheating</span>
            </div>
            <p className="text-xs text-muted-foreground">Rule violations</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-4 h-4 rounded bg-chart-4 flex items-center justify-center text-xs">!</span>
              <span className="font-medium">Detected</span>
            </div>
            <p className="text-xs text-muted-foreground">Caught cheating</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-4 h-4 rounded bg-primary flex items-center justify-center text-xs text-primary-foreground">✓</span>
              <span className="font-medium">Counter</span>
            </div>
            <p className="text-xs text-muted-foreground">Retaliation move</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

function PlayingCard({ suit, value }: { suit: 'spade' | 'heart' | 'diamond' | 'club'; value: string }) {
  const suitIcons = {
    spade: Spade,
    heart: Heart,
    diamond: Diamond,
    club: Club
  };
  
  const suitColors = {
    spade: 'text-foreground',
    heart: 'text-destructive',
    diamond: 'text-destructive',
    club: 'text-foreground'
  };

  const Icon = suitIcons[suit];
  
  return (
    <div className="w-16 h-24 rounded-md bg-card border-2 border-border flex flex-col items-center justify-center gap-1 hover-elevate transition-all">
      <span className={`text-2xl font-bold ${suitColors[suit]}`}>{value}</span>
      <Icon className={`w-5 h-5 ${suitColors[suit]}`} />
    </div>
  );
}
