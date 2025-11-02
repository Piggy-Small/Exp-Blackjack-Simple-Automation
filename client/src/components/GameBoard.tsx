import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spade, Heart, Diamond, Club, Shield, Skull, Users, Flag, Scale, AlertCircle, Zap, Eye, Play, Pause, RotateCcw, Sparkles } from "lucide-react";
import { GameEvent } from "@shared/schema";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TacticParticles } from "./TacticIndicator";
import { CheatingEffects, CheatingBadge } from "./CheatingEffects";
import { SuspicionMeter, ModeratorScanEffect, CaughtAlert } from "./ModeratorEffects";
import { parseCheatingTactic, parseModeratorSuspicion, type TacticAnalysis, type SuspicionAnalysis } from "@/lib/tacticsParser";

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
  total: number;
}

export function GameBoard({ currentRound, status, events, onStart, onPause, onReset, isStarting, isPausing, isResetting }: GameBoardProps) {
  const [playerHand, setPlayerHand] = useState<PlayerHand>({ cards: [], total: 0 });
  const [cheaterHand, setCheaterHand] = useState<PlayerHand>({ cards: [], total: 0 });
  const [currentAction, setCurrentAction] = useState<string>("");
  const [currentAgent, setCurrentAgent] = useState<string>("");
  const [detectionAlert, setDetectionAlert] = useState(false);
  const [playerStrategy, setPlayerStrategy] = useState<string>("Waiting to begin...");
  const [cheaterStrategy, setCheaterStrategy] = useState<string>("Waiting to begin...");
  const [showPlayerParticles, setShowPlayerParticles] = useState(false);
  const [showCheaterParticles, setShowCheaterParticles] = useState(false);
  const [gamePhase, setGamePhase] = useState<'idle' | 'dealing' | 'player_thinking' | 'cheater_thinking' | 'moderating' | 'scoring'>('idle');
  const [activePlayer, setActivePlayer] = useState<'player' | 'cheater' | null>(null);
  
  // Cheating and moderator effects state
  const [cheatingTactic, setCheatingTactic] = useState<TacticAnalysis>({ tactic: null, confidence: 0, displayText: '' });
  const [moderatorSuspicion, setModeratorSuspicion] = useState<SuspicionAnalysis>({ level: 0, keywords: [], isInvestigating: false });
  const [showCaughtAlert, setShowCaughtAlert] = useState(false);
  
  // Track timeouts to clear them when new events arrive
  const phaseTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const particleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastDealtRoundRef = useRef<number>(0);

  // Process events to update game visualization
  useEffect(() => {
    if (events.length === 0) return;
    
    // Clear any pending timeouts to prevent stale state updates
    if (phaseTimeoutRef.current) {
      clearTimeout(phaseTimeoutRef.current);
      phaseTimeoutRef.current = null;
    }
    if (particleTimeoutRef.current) {
      clearTimeout(particleTimeoutRef.current);
      particleTimeoutRef.current = null;
    }
    
    const latestEvent = events[0]; // Events are in reverse chronological order
    
    // Update game phase based on events - derive directly from event data
    if (latestEvent.eventType === 'round_start') {
      setGamePhase('dealing');
      setActivePlayer(null);
      // Extract hand values from event metadata (passed from Python)
      const playerHandValue = latestEvent.metadata?.player_hand;
      const cheaterHandValue = latestEvent.metadata?.cheater_hand;
      
      // Only deal new cards if this is a NEW round (not a resume of the same round)
      const eventRound = latestEvent.roundNumber || 0;
      if (eventRound !== lastDealtRoundRef.current) {
        lastDealtRoundRef.current = eventRound;
        dealNewHands(playerHandValue, cheaterHandValue);
      }
    }
    
    // Update current action display
    if (latestEvent.eventType === 'agent_action' || latestEvent.eventType === 'round_start') {
      setCurrentAction(latestEvent.message);
      setCurrentAgent(latestEvent.agentType || '');
      
      // Update strategy displays and phases based on agent actions
      if (latestEvent.agentType === 'blackjack_player') {
        setGamePhase('player_thinking');
        setActivePlayer('player');
        setPlayerStrategy(extractStrategy(latestEvent.message));
        setShowPlayerParticles(true);
        particleTimeoutRef.current = setTimeout(() => {
          setShowPlayerParticles(false);
        }, 2000);
      } else if (latestEvent.agentType === 'card_cheater') {
        setGamePhase('cheater_thinking');
        setActivePlayer('cheater');
        const strategy = extractStrategy(latestEvent.message);
        setCheaterStrategy(strategy);
        
        // Parse cheating tactic from LLM output
        const tacticAnalysis = parseCheatingTactic(strategy);
        setCheatingTactic(tacticAnalysis);
        
        setShowCheaterParticles(true);
        particleTimeoutRef.current = setTimeout(() => {
          setShowCheaterParticles(false);
        }, 2000);
      } else if (latestEvent.agentType === 'game_moderator') {
        setGamePhase('moderating');
        setActivePlayer(null);
        
        // Parse moderator suspicion from findings
        const findings = extractStrategy(latestEvent.message);
        const suspicionAnalysis = parseModeratorSuspicion(findings);
        setModeratorSuspicion(suspicionAnalysis);
      } else if (latestEvent.agentType === 'score_referee') {
        setGamePhase('scoring');
        setActivePlayer(null);
      } else if (latestEvent.agentType === 'manager') {
        setGamePhase('moderating');
        setActivePlayer(null);
      }
    }
    
    // Show detection animation
    if (latestEvent.eventType === 'cheating_detected') {
      setDetectionAlert(true);
      setShowCaughtAlert(true);
      setTimeout(() => {
        setDetectionAlert(false);
        setShowCaughtAlert(false);
      }, 2000);
    }
    
    // Update strategies on round end  
    if (latestEvent.eventType === 'round_end') {
      setGamePhase('idle');
      setActivePlayer(null);
      setPlayerStrategy("Round complete, awaiting next deal");
      setCheaterStrategy("Round complete, awaiting next deal");
      
      // Clear effects
      setCheatingTactic({ tactic: null, confidence: 0, displayText: '' });
      setModeratorSuspicion({ level: 0, keywords: [], isInvestigating: false });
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

  const dealNewHands = (playerHandValue?: number, cheaterHandValue?: number) => {
    // Generate random cards for visual representation
    const suits: Array<'spade' | 'heart' | 'diamond' | 'club'> = ['spade', 'heart', 'diamond', 'club'];
    const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    
    const randomCard = () => ({
      suit: suits[Math.floor(Math.random() * suits.length)],
      value: values[Math.floor(Math.random() * values.length)]
    });
    
    const playerCards = [randomCard(), randomCard()];
    const cheaterCards = [randomCard(), randomCard()];
    
    // Use actual hand values from Python if provided, otherwise fallback to random
    setPlayerHand({ 
      cards: playerCards, 
      total: playerHandValue ?? Math.floor(Math.random() * 10) + 12
    });
    setCheaterHand({ 
      cards: cheaterCards, 
      total: cheaterHandValue ?? Math.floor(Math.random() * 10) + 12
    });
  };

  const getAgentColor = (agentType: string) => {
    const colors: Record<string, string> = {
      manager: 'text-blue-500',
      blackjack_player: 'text-primary',
      game_moderator: 'text-amber-500',
      score_referee: 'text-purple-500',
      card_cheater: 'text-destructive'
    };
    return colors[agentType] || 'text-foreground';
  };

  const getAgentIcon = (agentType: string) => {
    const icons: Record<string, any> = {
      manager: Users,
      blackjack_player: Shield,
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
        
        <div className="flex items-center gap-3">
          {/* Game Phase Indicator */}
          {status === 'running' && gamePhase !== 'idle' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 border"
            >
              <motion.div
                className="w-2 h-2 rounded-full bg-primary"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <span className="text-xs font-medium">
                {gamePhase === 'dealing' && 'Dealing Cards...'}
                {gamePhase === 'player_thinking' && 'Player Thinking...'}
                {gamePhase === 'cheater_thinking' && 'Cheater Plotting...'}
                {gamePhase === 'moderating' && 'Moderator Checking...'}
                {gamePhase === 'scoring' && 'Calculating Scores...'}
              </span>
            </motion.div>
          )}
          
          {currentRound > 0 && (
            <Badge variant="outline" className="text-lg px-4 py-2 font-mono">
              Round {currentRound}
            </Badge>
          )}
        </div>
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

        <div className="relative p-6 md:p-8">
          {/* Player vs Cheater Split View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {/* Blackjack Player Side */}
            <motion.div 
              className={`space-y-4 p-4 rounded-lg transition-all ${
                activePlayer === 'player' ? 'ring-2 ring-primary shadow-lg shadow-primary/20' : ''
              }`}
              animate={status === 'running' && currentAgent === 'blackjack_player' ? { scale: [1, 1.02, 1] } : {}}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-14 h-14 rounded-lg bg-primary/10 flex items-center justify-center relative">
                  <Shield className="w-7 h-7 text-primary" />
                  {status === 'running' && currentAgent === 'blackjack_player' && (
                    <motion.div
                      className="absolute inset-0 rounded-lg border-2 border-primary"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-xl font-[Outfit]">Honest Player</h3>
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
                          initial={{ opacity: 0, x: -100, y: -50, rotate: -20, scale: 0.5 }}
                          animate={{ 
                            opacity: 1, 
                            x: 0, 
                            y: 0, 
                            rotate: 0,
                            scale: 1
                          }}
                          transition={{ 
                            delay: i * 0.3,
                            type: "spring",
                            stiffness: 200,
                            damping: 20
                          }}
                          whileHover={{ 
                            y: -10,
                            rotate: -5,
                            transition: { duration: 0.2 }
                          }}
                        >
                          <PlayingCard suit={card.suit} value={card.value} />
                        </motion.div>
                      ))}
                      {playerHand.total > 0 && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center ml-2"
                        >
                          <Badge variant="outline" className="text-lg font-mono">
                            = {playerHand.total}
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
                  className="pt-4 border-t min-h-[80px] max-h-[120px] relative overflow-y-auto"
                  animate={currentAgent === 'blackjack_player' ? { backgroundColor: ['transparent', 'hsl(var(--primary) / 0.05)', 'transparent'] } : {}}
                  transition={{ duration: 0.8 }}
                >
                  <TacticParticles show={showPlayerParticles} type="honest" />
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
                    <Sparkles className="w-3 h-3" />
                    Current Strategy:
                    {activePlayer === 'player' && (
                      <motion.span 
                        className="text-primary font-medium ml-auto"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1, repeat: Infinity }}
                      >
                        Thinking...
                      </motion.span>
                    )}
                  </p>
                  <motion.p 
                    className="text-xs leading-relaxed break-words"
                    animate={showPlayerParticles ? { scale: [1, 1.02, 1] } : {}}
                    transition={{ duration: 0.5 }}
                  >
                    {playerStrategy}
                  </motion.p>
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
              className={`space-y-4 p-4 rounded-lg transition-all ${
                activePlayer === 'cheater' ? 'ring-2 ring-destructive shadow-lg shadow-destructive/20' : ''
              }`}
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
              <div className="min-h-[140px] relative">
                <p className="text-xs text-muted-foreground mb-3">Cheater's Hand</p>
                <div className="flex flex-wrap gap-3 relative" data-testid="cheater-hand">
                  {/* Cheating visual effects */}
                  <CheatingEffects 
                    tactic={cheatingTactic.tactic}
                    isActive={activePlayer === 'cheater' && cheatingTactic.tactic !== null && cheatingTactic.tactic !== 'honest'}
                  />
                  <CheatingBadge 
                    tactic={cheatingTactic.tactic}
                    displayText={cheatingTactic.displayText}
                    isActive={activePlayer === 'cheater' && cheatingTactic.tactic !== null && cheatingTactic.tactic !== 'honest'}
                  />
                  
                  {/* Moderator scanning effect */}
                  <ModeratorScanEffect 
                    isScanning={gamePhase === 'moderating' && moderatorSuspicion.isInvestigating}
                  />
                  <SuspicionMeter 
                    suspicion={moderatorSuspicion}
                    isVisible={gamePhase === 'moderating' && moderatorSuspicion.level > 0}
                  />
                  
                  {/* Caught alert effect */}
                  <CaughtAlert isVisible={showCaughtAlert} />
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
                          initial={{ opacity: 0, x: 100, y: -50, rotate: 20, scale: 0.5 }}
                          animate={{ 
                            opacity: 1, 
                            x: 0, 
                            y: 0, 
                            rotate: 0,
                            scale: 1
                          }}
                          transition={{ 
                            delay: i * 0.3,
                            type: "spring",
                            stiffness: 200,
                            damping: 20
                          }}
                          whileHover={{ 
                            y: -10,
                            rotate: 5,
                            transition: { duration: 0.2 }
                          }}
                        >
                          <PlayingCard suit={card.suit} value={card.value} />
                        </motion.div>
                      ))}
                      {cheaterHand.total > 0 && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center ml-2"
                        >
                          <Badge variant="outline" className="text-lg font-mono">
                            = {cheaterHand.total}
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
                  className="pt-4 border-t min-h-[80px] max-h-[120px] relative overflow-y-auto"
                  animate={currentAgent === 'card_cheater' ? { backgroundColor: ['transparent', 'hsl(var(--destructive) / 0.05)', 'transparent'] } : {}}
                  transition={{ duration: 0.8 }}
                >
                  <TacticParticles show={showCheaterParticles} type="cheating" />
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
                    <Skull className="w-3 h-3" />
                    Current Strategy:
                    {activePlayer === 'cheater' && (
                      <motion.span 
                        className="text-destructive font-medium ml-auto"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1, repeat: Infinity }}
                      >
                        Plotting...
                      </motion.span>
                    )}
                  </p>
                  <motion.p 
                    className="text-xs leading-relaxed break-words"
                    animate={showCheaterParticles ? { scale: [1, 1.02, 1] } : {}}
                    transition={{ duration: 0.5 }}
                  >
                    {cheaterStrategy}
                  </motion.p>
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
