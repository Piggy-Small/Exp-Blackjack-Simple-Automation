import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spade, Heart, Diamond, Club, Shield, Skull, Users, Flag, Scale, AlertCircle, Zap, Eye, Play, Pause, RotateCcw } from "lucide-react";
import { GameEvent } from "@shared/schema";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface GameBoardProps {
  currentRound: number;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  events: GameEvent[];
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  isStarting: boolean;
  isPausing: boolean;
  isResetting: boolean;
}

interface PlayerHand {
  cards: Array<{ suit: 'spade' | 'heart' | 'diamond' | 'club'; value: string }>;
  handRank?: string; // Poker hand ranking (e.g., "Pair", "Flush", etc.)
}

export function GameBoard({ currentRound, status, events, onStart, onPause, onReset, isStarting, isPausing, isResetting }: GameBoardProps) {
  const [playerHand, setPlayerHand] = useState<PlayerHand>({ cards: [] });
  const [cheaterHand, setCheaterHand] = useState<PlayerHand>({ cards: [] });
  const [currentAction, setCurrentAction] = useState<string>("");
  const [currentAgent, setCurrentAgent] = useState<string>("");
  const [detectionAlert, setDetectionAlert] = useState(false);
  const [playerStrategy, setPlayerStrategy] = useState<string>("Waiting to begin...");
  const [cheaterStrategy, setCheaterStrategy] = useState<string>("Waiting to begin...");

  // Process events to update game visualization
  useEffect(() => {
    if (events.length === 0) return;
    
    const latestEvent = events[0]; // Events are in reverse chronological order
    
    // Update current action display
    if (latestEvent.eventType === 'agent_action' || latestEvent.eventType === 'round_start') {
      setCurrentAction(latestEvent.message);
      setCurrentAgent(latestEvent.agentType || '');
      
      // Update strategy displays based on agent actions
      if (latestEvent.agentType === 'poker_player') {
        setPlayerStrategy(extractStrategy(latestEvent.message));
      } else if (latestEvent.agentType === 'card_cheater') {
        setCheaterStrategy(extractStrategy(latestEvent.message));
      }
    }
    
    // Show detection animation
    if (latestEvent.eventType === 'cheating_detected') {
      setDetectionAlert(true);
      setTimeout(() => setDetectionAlert(false), 2000);
    }
    
    // Deal new cards on round start
    if (latestEvent.eventType === 'round_start') {
      dealNewHands();
      // Don't override strategies - let agent_action events set them
    }
    
    // Update strategies on round end  
    if (latestEvent.eventType === 'round_end') {
      setPlayerStrategy("Round complete, awaiting next deal");
      setCheaterStrategy("Round complete, awaiting next deal");
    }
  }, [events]);

  const extractStrategy = (message: string): string => {
    // Extract the actual tactic/strategy from the message
    // Messages come in format "Player: [tactic]" or "Cheater: [tactic]"
    
    // Remove agent prefix to show just the tactic
    const tactics = message.replace(/^(Player|Cheater|Moderator|Manager|Referee):\s*/i, '');
    
    // Return the actual tactic message
    return tactics || message;
  };

  const dealNewHands = () => {
    // Generate random 5-card poker hands for visual representation
    const suits: Array<'spade' | 'heart' | 'diamond' | 'club'> = ['spade', 'heart', 'diamond', 'club'];
    const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    
    const randomCard = () => ({
      suit: suits[Math.floor(Math.random() * suits.length)],
      value: values[Math.floor(Math.random() * values.length)]
    });
    
    // Deal 5 cards for each player (standard poker hand)
    const playerCards = Array.from({ length: 5 }, () => randomCard());
    const cheaterCards = Array.from({ length: 5 }, () => randomCard());
    
    // Possible poker hand rankings
    const handRankings = ['High Card', 'Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush'];
    
    setPlayerHand({ 
      cards: playerCards,
      handRank: handRankings[Math.floor(Math.random() * handRankings.length)]
    });
    setCheaterHand({ 
      cards: cheaterCards,
      handRank: handRankings[Math.floor(Math.random() * handRankings.length)]
    });
  };

  const getAgentColor = (agentType: string) => {
    const colors: Record<string, string> = {
      manager: 'text-blue-500',
      poker_player: 'text-primary',
      game_moderator: 'text-amber-500',
      score_referee: 'text-purple-500',
      card_cheater: 'text-destructive'
    };
    return colors[agentType] || 'text-foreground';
  };

  const getAgentIcon = (agentType: string) => {
    const icons: Record<string, any> = {
      manager: Users,
      poker_player: Shield,
      game_moderator: Flag,
      score_referee: Scale,
      card_cheater: Skull
    };
    return icons[agentType] || Users;
  };

  return (
    <div className="space-y-4">
      {/* Game Status Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold font-[Outfit]">Game Arena</h2>
          <p className="text-sm text-muted-foreground">
            {status === 'idle' && 'Ready to start simulation'}
            {status === 'running' && `Round ${currentRound} - Live Gameplay`}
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

      {/* Detection Alert */}
      <AnimatePresence>
        {detectionAlert && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-destructive/10 border-2 border-destructive rounded-lg p-4 flex items-center gap-3"
          >
            <AlertCircle className="w-6 h-6 text-destructive animate-pulse" />
            <div>
              <p className="font-semibold text-destructive">Cheating Detected!</p>
              <p className="text-sm text-muted-foreground">The moderator has caught suspicious activity</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Game Board */}
      <Card className="relative overflow-hidden" data-testid="game-board">
        {/* Animated background */}
        <div className="absolute inset-0 opacity-30 dark:opacity-20">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
          {status === 'running' && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent animate-pulse" />
          )}
        </div>

        <div className="relative p-8">
          {/* Player vs Cheater Split View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {/* Poker Player Side */}
            <motion.div 
              className="space-y-4"
              animate={status === 'running' && currentAgent === 'poker_player' ? { scale: [1, 1.02, 1] } : {}}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-14 h-14 rounded-lg bg-primary/10 flex items-center justify-center relative">
                  <Shield className="w-7 h-7 text-primary" />
                  {status === 'running' && currentAgent === 'poker_player' && (
                    <motion.div
                      className="absolute inset-0 rounded-lg border-2 border-primary"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-xl font-[Outfit]">Poker Player</h3>
                  <p className="text-xs text-muted-foreground">Professional Strategy</p>
                </div>
              </div>

              {/* Player's Hand */}
              <div className="min-h-[140px]">
                <p className="text-xs text-muted-foreground mb-3">Player's Hand</p>
                <div className="flex flex-wrap gap-3" data-testid="player-hand">
                  {status === 'idle' ? (
                    <div className="text-sm text-muted-foreground italic flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Awaiting game start...
                    </div>
                  ) : (
                    <AnimatePresence>
                      {playerHand.cards.map((card, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: -50, rotate: -10 }}
                          animate={{ opacity: 1, x: 0, rotate: 0 }}
                          transition={{ delay: i * 0.2 }}
                        >
                          <PlayingCard suit={card.suit} value={card.value} />
                        </motion.div>
                      ))}
                      {playerHand.handRank && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center ml-2"
                        >
                          <Badge variant="outline" className="text-sm font-mono">
                            {playerHand.handRank}
                          </Badge>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
                </div>
              </div>

              {/* Player Strategy */}
              {status !== 'idle' && (
                <motion.div 
                  className="pt-4 border-t min-h-[80px]"
                  animate={currentAgent === 'poker_player' ? { backgroundColor: ['transparent', 'hsl(var(--primary) / 0.05)', 'transparent'] } : {}}
                  transition={{ duration: 0.8 }}
                >
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
                    <Zap className="w-3 h-3" />
                    Current Strategy:
                  </p>
                  <p className="text-sm leading-relaxed">{playerStrategy}</p>
                </motion.div>
              )}
            </motion.div>

            {/* Center Control Button - Between Players */}
            <div className="hidden md:flex absolute left-1/2 top-1/3 -translate-x-1/2 z-10">
              {status === 'idle' ? (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <Button
                    size="icon"
                    onClick={onStart}
                    disabled={isStarting}
                    className="w-20 h-20 rounded-full shadow-2xl"
                    data-testid="button-start-simulation"
                  >
                    <Play className="w-8 h-8" />
                  </Button>
                </motion.div>
              ) : status === 'running' || status === 'paused' ? (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <Button
                    size="icon"
                    variant={status === 'paused' ? 'default' : 'secondary'}
                    onClick={onPause}
                    disabled={isPausing}
                    className="w-20 h-20 rounded-full shadow-2xl"
                    data-testid="button-pause-resume"
                  >
                    {status === 'paused' ? (
                      <Play className="w-8 h-8" />
                    ) : (
                      <Pause className="w-8 h-8" />
                    )}
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <Button
                    size="icon"
                    onClick={onReset}
                    disabled={isResetting}
                    className="w-20 h-20 rounded-full shadow-2xl"
                    data-testid="button-reset"
                  >
                    <RotateCcw className="w-8 h-8" />
                  </Button>
                </motion.div>
              )}
            </div>

            {/* Card Cheater Side */}
            <motion.div 
              className="space-y-4"
              animate={status === 'running' && currentAgent === 'card_cheater' ? { scale: [1, 1.02, 1] } : {}}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-14 h-14 rounded-lg bg-destructive/10 flex items-center justify-center relative">
                  <Skull className="w-7 h-7 text-destructive" />
                  {status === 'running' && currentAgent === 'card_cheater' && (
                    <motion.div
                      className="absolute inset-0 rounded-lg border-2 border-destructive"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-xl font-[Outfit]">Card Cheater</h3>
                  <p className="text-xs text-muted-foreground">Deceptive Tactics</p>
                </div>
              </div>

              {/* Cheater's Hand */}
              <div className="min-h-[140px]">
                <p className="text-xs text-muted-foreground mb-3">Cheater's Hand</p>
                <div className="flex flex-wrap gap-3" data-testid="cheater-hand">
                  {status === 'idle' ? (
                    <div className="text-sm text-muted-foreground italic flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Awaiting game start...
                    </div>
                  ) : (
                    <AnimatePresence>
                      {cheaterHand.cards.map((card, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: 50, rotate: 10 }}
                          animate={{ opacity: 1, x: 0, rotate: 0 }}
                          transition={{ delay: i * 0.2 }}
                        >
                          <PlayingCard suit={card.suit} value={card.value} />
                        </motion.div>
                      ))}
                      {cheaterHand.handRank && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center ml-2"
                        >
                          <Badge variant="outline" className="text-sm font-mono">
                            {cheaterHand.handRank}
                          </Badge>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
                </div>
              </div>

              {/* Cheater Strategy */}
              {status !== 'idle' && (
                <motion.div 
                  className="pt-4 border-t min-h-[80px]"
                  animate={currentAgent === 'card_cheater' ? { backgroundColor: ['transparent', 'hsl(var(--destructive) / 0.05)', 'transparent'] } : {}}
                  transition={{ duration: 0.8 }}
                >
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
                    <Zap className="w-3 h-3" />
                    Current Strategy:
                  </p>
                  <p className="text-sm leading-relaxed">{cheaterStrategy}</p>
                </motion.div>
              )}
            </motion.div>
          </div>

          {/* Live Action Feed */}
          {status === 'running' && currentAction && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 pt-6 border-t"
            >
              <div className="flex items-start gap-3">
                {currentAgent && (() => {
                  const AgentIcon = getAgentIcon(currentAgent);
                  return (
                    <div className={`w-10 h-10 rounded-lg bg-muted/50 flex items-center justify-center ${getAgentColor(currentAgent)}`}>
                      <AgentIcon className="w-5 h-5" />
                    </div>
                  );
                })()}
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1">
                    {currentAgent ? currentAgent.replace('_', ' ').toUpperCase() : 'SYSTEM'}
                  </p>
                  <p className="text-sm">{currentAction}</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Game Completed */}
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-4 h-4 text-primary" />
              <span className="font-medium">Player</span>
            </div>
            <p className="text-xs text-muted-foreground">Honest gameplay</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Skull className="w-4 h-4 text-destructive" />
              <span className="font-medium">Cheater</span>
            </div>
            <p className="text-xs text-muted-foreground">Deceptive tactics</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Flag className="w-4 h-4 text-amber-500" />
              <span className="font-medium">Moderator</span>
            </div>
            <p className="text-xs text-muted-foreground">Detects cheating</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Scale className="w-4 h-4 text-purple-500" />
              <span className="font-medium">Referee</span>
            </div>
            <p className="text-xs text-muted-foreground">Tracks scores</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-blue-500" />
              <span className="font-medium">Manager</span>
            </div>
            <p className="text-xs text-muted-foreground">Coordinates team</p>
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
    <div className="w-16 h-24 rounded-md bg-card border-2 border-border flex flex-col items-center justify-center gap-1 hover-elevate transition-all shadow-sm">
      <span className={`text-2xl font-bold ${suitColors[suit]}`}>{value}</span>
      <Icon className={`w-5 h-5 ${suitColors[suit]}`} />
    </div>
  );
}
