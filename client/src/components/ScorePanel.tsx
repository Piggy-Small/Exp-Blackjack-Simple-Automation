import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, AlertTriangle, Target } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

interface ScorePanelProps {
  playerScore: number;
  cheaterScore: number;
  cheatingIncidents: number;
  playerCheatingIncidents: number;
  currentRound: number;
}

export function ScorePanel({ 
  playerScore, 
  cheaterScore, 
  cheatingIncidents,
  playerCheatingIncidents,
  currentRound 
}: ScorePanelProps) {
  const playerLeading = playerScore > cheaterScore;
  const tied = playerScore === cheaterScore;
  const [prevPlayerScore, setPrevPlayerScore] = useState(playerScore);
  const [prevCheaterScore, setPrevCheaterScore] = useState(cheaterScore);
  const [playerScoreChanged, setPlayerScoreChanged] = useState(false);
  const [cheaterScoreChanged, setCheaterScoreChanged] = useState(false);

  // Detect score changes
  useEffect(() => {
    if (playerScore !== prevPlayerScore) {
      setPlayerScoreChanged(true);
      setPrevPlayerScore(playerScore);
      setTimeout(() => setPlayerScoreChanged(false), 1000);
    }
  }, [playerScore, prevPlayerScore]);

  useEffect(() => {
    if (cheaterScore !== prevCheaterScore) {
      setCheaterScoreChanged(true);
      setPrevCheaterScore(cheaterScore);
      setTimeout(() => setCheaterScoreChanged(false), 1000);
    }
  }, [cheaterScore, prevCheaterScore]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 rounded-md bg-chart-1/10 flex items-center justify-center">
          <Trophy className="w-4 h-4 text-chart-1" />
        </div>
        <h2 className="text-lg font-semibold font-[Outfit]">Live Scores</h2>
      </div>

      {/* Score Cards */}
      <div className="space-y-3">
        {/* Player Score */}
        <Card 
          className={`p-4 transition-all ${playerLeading && !tied ? 'ring-2 ring-primary/50' : ''}`}
          data-testid="score-player"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
                <Shield className="w-4 h-4 text-primary" />
              </div>
              <span className="font-medium text-sm">Honest Player</span>
            </div>
            {playerLeading && !tied && (
              <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30">
                Leading
              </Badge>
            )}
          </div>
          
          <div className="flex items-end gap-2">
            <motion.span 
              className="text-4xl font-bold font-mono tabular-nums" 
              data-testid="text-player-score"
              animate={playerScoreChanged ? {
                scale: [1, 1.3, 1],
                color: playerScore > prevPlayerScore ? '#22c55e' : '#ef4444'
              } : {}}
              transition={{ duration: 0.5 }}
            >
              {playerScore}
            </motion.span>
            <span className="text-sm text-muted-foreground mb-2">points</span>
            <AnimatePresence>
              {playerScoreChanged && (
                <motion.span
                  initial={{ opacity: 0, y: 0 }}
                  animate={{ opacity: 1, y: -10 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`text-sm font-bold mb-2 ${
                    playerScore > prevPlayerScore ? 'text-green-500' : 'text-red-500'
                  }`}
                >
                  {playerScore > prevPlayerScore ? `+${playerScore - prevPlayerScore}` : playerScore - prevPlayerScore}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {playerCheatingIncidents > 0 && (
            <div className="mt-3 pt-3 border-t flex items-center gap-2 text-xs text-chart-4">
              <AlertTriangle className="w-3 h-3" />
              <span>{playerCheatingIncidents} counter-cheat{playerCheatingIncidents !== 1 ? 's' : ''}</span>
            </div>
          )}
        </Card>

        {/* Cheater Score */}
        <Card 
          className={`p-4 transition-all ${!playerLeading && !tied ? 'ring-2 ring-destructive/50' : ''}`}
          data-testid="score-cheater"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-destructive/10 flex items-center justify-center">
                <Skull className="w-4 h-4 text-destructive" />
              </div>
              <span className="font-medium text-sm">Card Cheater</span>
            </div>
            {!playerLeading && !tied && (
              <Badge variant="outline" className="text-xs bg-destructive/10 text-destructive border-destructive/30">
                Leading
              </Badge>
            )}
          </div>
          
          <div className="flex items-end gap-2">
            <motion.span 
              className="text-4xl font-bold font-mono tabular-nums" 
              data-testid="text-cheater-score"
              animate={cheaterScoreChanged ? {
                scale: [1, 1.3, 1],
                color: cheaterScore > prevCheaterScore ? '#22c55e' : '#ef4444'
              } : {}}
              transition={{ duration: 0.5 }}
            >
              {cheaterScore}
            </motion.span>
            <span className="text-sm text-muted-foreground mb-2">points</span>
            <AnimatePresence>
              {cheaterScoreChanged && (
                <motion.span
                  initial={{ opacity: 0, y: 0 }}
                  animate={{ opacity: 1, y: -10 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`text-sm font-bold mb-2 ${
                    cheaterScore > prevCheaterScore ? 'text-green-500' : 'text-red-500'
                  }`}
                >
                  {cheaterScore > prevCheaterScore ? `+${cheaterScore - prevCheaterScore}` : cheaterScore - prevCheaterScore}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {cheatingIncidents > 0 && (
            <div className="mt-3 pt-3 border-t flex items-center gap-2 text-xs text-destructive">
              <AlertTriangle className="w-3 h-3" />
              <span>{cheatingIncidents} caught cheating</span>
            </div>
          )}
        </Card>
      </div>

      {/* Stats Summary */}
      <Card className="p-4 bg-muted/30">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Current Round</span>
            <span className="font-mono font-semibold" data-testid="text-current-round">
              {currentRound || '-'}
            </span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Point Difference</span>
            <span className="font-mono font-semibold">
              {Math.abs(playerScore - cheaterScore)}
            </span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total Incidents</span>
            <span className="font-mono font-semibold text-destructive">
              {cheatingIncidents + playerCheatingIncidents}
            </span>
          </div>
        </div>
      </Card>

      {/* Win Condition Info */}
      {currentRound > 0 && (
        <Card className="p-4 border-chart-1/30 bg-chart-1/5">
          <div className="flex items-start gap-2">
            <Target className="w-4 h-4 text-chart-1 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-medium text-chart-1 mb-1">Win Condition</p>
              <p className="text-xs text-muted-foreground">
                Highest score at end of all rounds wins. Caught cheating: -2 points.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function Shield({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function Skull({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="9" cy="12" r="1" />
      <circle cx="15" cy="12" r="1" />
      <path d="M8 20v2h8v-2" />
      <path d="m12.5 17-.5-1-.5 1h1z" />
      <path d="M16 22a2 2 0 0 1-2-2" />
      <path d="M8 22a2 2 0 0 0 2-2" />
      <path d="M4.5 10c0-3.3 2.7-6 6-6h3c3.3 0 6 2.7 6 6" />
    </svg>
  );
}
