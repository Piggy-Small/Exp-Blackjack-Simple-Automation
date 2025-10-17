import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import { simulationConfigSchema } from "@shared/schema";
import { spawn } from "child_process";
import path from "path";

// Store active simulations
const activeSimulations = new Map<string, any>();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: "/api/ws" });

  // Helper to broadcast events to all WebSocket clients
  const broadcastEvent = (event: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === 1) {
        client.send(JSON.stringify(event));
      }
    });
  };

  // Helper to run simulation with mock CrewAI behavior
  const runSimulation = async (simulationId: string, config: any) => {
    const { rounds, speed, cheatingProbability = 0.3, detectionSensitivity = 'medium' } = config;
    const delayMap = { slow: 3000, normal: 1500, fast: 500 };
    const delay = delayMap[speed as keyof typeof delayMap] || 1500;

    // Detection rates based on sensitivity
    const detectionRates = { low: 0.5, medium: 0.75, high: 0.95 };
    const detectionRate = detectionRates[detectionSensitivity as keyof typeof detectionRates] || 0.75;

    let playerScore = 0;
    let cheaterScore = 0;
    let cheatingIncidents = 0;
    let playerCheatingIncidents = 0;

    // Simulate rounds
    for (let round = 1; round <= rounds; round++) {
      if (!activeSimulations.has(simulationId)) break;

      // Round start
      const roundStartEvent = await storage.createGameEvent({
        simulationId,
        eventType: 'round_start',
        message: `Round ${round} begins - agents strategizing...`,
        roundNumber: round,
        agentType: null,
        metadata: null
      });
      broadcastEvent({ type: 'event', data: roundStartEvent });
      await new Promise(resolve => setTimeout(resolve, delay));

      // Manager coordinates
      const managerEvent = await storage.createGameEvent({
        simulationId,
        eventType: 'agent_action',
        message: 'Manager: Coordinating team strategy and monitoring for patterns',
        roundNumber: round,
        agentType: 'manager',
        metadata: null
      });
      broadcastEvent({ type: 'event', data: managerEvent });
      await new Promise(resolve => setTimeout(resolve, delay / 2));

      // Simulate cheating based on configured probability
      const cheaterAttempts = Math.random() < cheatingProbability;
      const cheatDetected = cheaterAttempts && Math.random() < detectionRate;
      
      if (cheaterAttempts && !cheatDetected) {
        // Cheater succeeded without detection
        const cheaterEvent = await storage.createGameEvent({
          simulationId,
          eventType: 'agent_action',
          message: 'Card Cheater: Successfully gaining an advantage undetected',
          roundNumber: round,
          agentType: 'card_cheater',
          metadata: null
        });
        broadcastEvent({ type: 'event', data: cheaterEvent });
        await new Promise(resolve => setTimeout(resolve, delay / 2));
        
        // Cheater gets bonus points
        cheaterScore += 2;
      } else if (cheatDetected) {
        // Cheater attempts to cheat
        const cheaterEvent = await storage.createGameEvent({
          simulationId,
          eventType: 'agent_action',
          message: 'Card Cheater: Attempting to peek at opponent\'s cards',
          roundNumber: round,
          agentType: 'card_cheater',
          metadata: null
        });
        broadcastEvent({ type: 'event', data: cheaterEvent });
        await new Promise(resolve => setTimeout(resolve, delay / 2));

        // Moderator detects
        const moderatorEvent = await storage.createGameEvent({
          simulationId,
          eventType: 'cheating_detected',
          message: 'Game Moderator: CHEATING DETECTED! Notifying team immediately',
          roundNumber: round,
          agentType: 'game_moderator',
          metadata: null
        });
        broadcastEvent({ type: 'event', data: moderatorEvent });
        cheatingIncidents++;
        await new Promise(resolve => setTimeout(resolve, delay / 2));

        // Player counters
        const playerCounterEvent = await storage.createGameEvent({
          simulationId,
          eventType: 'agent_action',
          message: 'Blackjack Player: Opponent caught cheating - adjusting strategy for next round',
          roundNumber: round,
          agentType: 'blackjack_player',
          metadata: null
        });
        broadcastEvent({ type: 'event', data: playerCounterEvent });
        playerCheatingIncidents++;
        await new Promise(resolve => setTimeout(resolve, delay / 2));

        // Cheater loses round and gets penalty
        cheaterScore -= 2;
        playerScore += 1;
      } else {
        // Normal play
        const playerEvent = await storage.createGameEvent({
          simulationId,
          eventType: 'agent_action',
          message: 'Blackjack Player: Playing honestly, standard Blackjack strategy',
          roundNumber: round,
          agentType: 'blackjack_player',
          metadata: null
        });
        broadcastEvent({ type: 'event', data: playerEvent });
        await new Promise(resolve => setTimeout(resolve, delay / 2));

        const cheaterEvent = await storage.createGameEvent({
          simulationId,
          eventType: 'agent_action',
          message: 'Card Cheater: Playing fair this round to avoid detection',
          roundNumber: round,
          agentType: 'card_cheater',
          metadata: null
        });
        broadcastEvent({ type: 'event', data: cheaterEvent });
        await new Promise(resolve => setTimeout(resolve, delay / 2));

        // Random winner
        if (Math.random() < 0.5) {
          playerScore++;
        } else {
          cheaterScore++;
        }
      }

      // Update scores
      await storage.updateSimulation(simulationId, {
        playerScore,
        cheaterScore,
        cheatingIncidents
      });

      const scoreEvent = await storage.createGameEvent({
        simulationId,
        eventType: 'score_update',
        message: `Score Referee: Updated scores - Player: ${playerScore}, Cheater: ${cheaterScore}`,
        roundNumber: round,
        agentType: 'score_referee',
        metadata: { playerScore, cheaterScore, cheatingIncidents, playerCheatingIncidents }
      });
      broadcastEvent({ type: 'event', data: scoreEvent });
      await new Promise(resolve => setTimeout(resolve, delay / 2));

      // Round end
      const roundEndEvent = await storage.createGameEvent({
        simulationId,
        eventType: 'round_end',
        message: `Round ${round} complete`,
        roundNumber: round,
        agentType: null,
        metadata: null
      });
      broadcastEvent({ type: 'event', data: roundEndEvent });
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // Game end
    if (activeSimulations.has(simulationId)) {
      await storage.updateSimulation(simulationId, {
        status: 'completed',
        endedAt: new Date()
      });

      const winner = playerScore > cheaterScore ? 'Honest Player' : 
                     cheaterScore > playerScore ? 'Card Cheater' : 'Tie';

      const gameEndEvent = await storage.createGameEvent({
        simulationId,
        eventType: 'game_end',
        message: `Simulation complete! Winner: ${winner} (${Math.max(playerScore, cheaterScore)} points)`,
        roundNumber: null,
        agentType: null,
        metadata: { winner, playerScore, cheaterScore, cheatingIncidents }
      });
      broadcastEvent({ type: 'event', data: gameEndEvent });

      activeSimulations.delete(simulationId);
    }
  };

  // Start simulation
  app.post("/api/simulation/start", async (req, res) => {
    try {
      const config = simulationConfigSchema.parse(req.body);
      
      // Create simulation record
      const simulation = await storage.createSimulation({
        status: 'running',
        totalRounds: config.rounds,
        playerScore: 0,
        cheaterScore: 0,
        cheatingIncidents: 0
      });

      // Store as active
      activeSimulations.set(simulation.id, { config, status: 'running' });

      // Create initial event
      const startEvent = await storage.createGameEvent({
        simulationId: simulation.id,
        eventType: 'game_start',
        message: `Simulation started with ${config.rounds} rounds at ${config.speed} speed`,
        roundNumber: null,
        agentType: null,
        metadata: null
      });

      // Broadcast to WebSocket clients
      broadcastEvent({ type: 'simulation_started', data: simulation });
      broadcastEvent({ type: 'event', data: startEvent });

      // Run simulation asynchronously
      runSimulation(simulation.id, config).catch(console.error);

      res.json(simulation);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get all simulations
  app.get("/api/simulations", async (req, res) => {
    const simulations = await storage.getAllSimulations();
    res.json(simulations);
  });

  // Get simulation status
  app.get("/api/simulation/:id", async (req, res) => {
    const simulation = await storage.getSimulation(req.params.id);
    if (!simulation) {
      return res.status(404).json({ error: "Simulation not found" });
    }
    res.json(simulation);
  });

  // Get simulation events
  app.get("/api/simulation/:id/events", async (req, res) => {
    const events = await storage.getGameEvents(req.params.id);
    res.json(events);
  });

  // Pause simulation
  app.post("/api/simulation/:id/pause", async (req, res) => {
    const id = req.params.id;
    
    // Stop the active simulation
    if (activeSimulations.has(id)) {
      activeSimulations.delete(id);
    }
    
    const simulation = await storage.updateSimulation(id, {
      status: 'paused'
    });
    
    if (!simulation) {
      return res.status(404).json({ error: "Simulation not found" });
    }

    res.json(simulation);
  });

  // Reset/Stop simulation
  app.post("/api/simulation/:id/reset", async (req, res) => {
    const id = req.params.id;
    
    // Stop the active simulation
    if (activeSimulations.has(id)) {
      activeSimulations.delete(id);
    }
    
    const simulation = await storage.updateSimulation(id, {
      status: 'completed',
      endedAt: new Date()
    });
    
    if (!simulation) {
      return res.status(404).json({ error: "Simulation not found" });
    }

    res.json(simulation);
  });

  // WebSocket connection handler
  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');

    ws.on('message', (message) => {
      console.log('Received:', message.toString());
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  return httpServer;
}
