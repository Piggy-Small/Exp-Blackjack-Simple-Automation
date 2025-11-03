import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import { simulationConfigSchema } from "@shared/schema";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

  // Helper to run CrewAI simulation via Python subprocess
  const runSimulation = async (simulationId: string, config: any, resumeState?: { startRound: number, playerScore: number, cheaterScore: number, cheatingIncidents: number }) => {
    const { rounds, speed, detectionSensitivity = 'medium', cheatingProbability = 0.3 } = config;

    return new Promise<void>((resolve, reject) => {
      // Spawn Python process
      const pythonScript = path.join(__dirname, 'run_crew_simulation.py');
      const args = [
        pythonScript,
        '--rounds', rounds.toString(),
        '--speed', speed,
        '--detection-sensitivity', detectionSensitivity,
        '--cheating-probability', cheatingProbability.toString()
      ];
      
      // Add resume parameters if resuming from paused state
      if (resumeState) {
        args.push('--start-round', resumeState.startRound.toString());
        args.push('--player-score', resumeState.playerScore.toString());
        args.push('--cheater-score', resumeState.cheaterScore.toString());
        args.push('--cheating-incidents', resumeState.cheatingIncidents.toString());
      }
      
      const pythonProcess = spawn('python3', args);

      let currentRound = resumeState?.startRound || 0;
      let playerScore = resumeState?.playerScore || 0;
      let cheaterScore = resumeState?.cheaterScore || 0;
      let cheatingIncidents = resumeState?.cheatingIncidents || 0;

      // Parse JSON events from Python stdout
      pythonProcess.stdout.on('data', async (data) => {
        const lines = data.toString().split('\n').filter((line: string) => line.trim());
        
        for (const line of lines) {
          // Skip non-JSON lines (CrewAI rich output can leak through)
          const trimmed = line.trim();
          if (!trimmed.startsWith('{')) {
            // This is not JSON - skip it (likely CrewAI formatting)
            continue;
          }
          
          try {
            const event = JSON.parse(line);
            
            // Extract round number if available
            if (event.metadata?.round) {
              currentRound = event.metadata.round;
            }

            // Track scores from score_update events (support both camelCase and snake_case)
            if (event.type === 'score_update' && event.metadata) {
              if (event.metadata.playerScore !== undefined) playerScore = event.metadata.playerScore;
              else if (event.metadata.player_score !== undefined) playerScore = event.metadata.player_score;
              
              if (event.metadata.cheaterScore !== undefined) cheaterScore = event.metadata.cheaterScore;
              else if (event.metadata.cheater_score !== undefined) cheaterScore = event.metadata.cheater_score;
            }

            // Track cheating incidents
            if (event.type === 'cheating_detected') {
              cheatingIncidents++;
            }

            // Map Python event types to game event types
            let eventType = event.type;
            if (event.type === 'agent_thinking') eventType = 'agent_action';
            if (event.type === 'agents_created' || event.type === 'tasks_created') eventType = 'agent_action';

            // Create game event in database
            const gameEvent = await storage.createGameEvent({
              simulationId,
              eventType: eventType as any,
              message: event.message,
              roundNumber: currentRound || null,
              agentType: event.agent_type || null,
              metadata: event.metadata || null
            });

            // Broadcast to WebSocket clients
            broadcastEvent({ type: 'event', data: gameEvent });

            // Update simulation scores periodically
            if (event.type === 'score_update' || event.type === 'round_end') {
              await storage.updateSimulation(simulationId, {
                playerScore,
                cheaterScore,
                cheatingIncidents
              });
            }

          } catch (error: any) {
            // Only log parse errors for lines that look like they should be JSON
            if (trimmed.startsWith('{')) {
              console.error('Error parsing Python JSON event:', line.substring(0, 100) + '...');
              console.error('Parse error:', error.message);
            }
          }
        }
      });

      // Handle errors from Python stderr
      pythonProcess.stderr.on('data', (data) => {
        console.error('Python stderr:', data.toString());
      });

      // Handle process completion
      pythonProcess.on('close', async (code, signal) => {
        // Check if simulation was intentionally stopped (pause/reset)
        const wasDeliberatelyStopped = signal === 'SIGTERM' || !activeSimulations.has(simulationId);
        
        if (wasDeliberatelyStopped) {
          // Process was killed intentionally (pause/reset) - don't override status
          resolve();
        } else if (code === 0) {
          // Simulation completed successfully
          await storage.updateSimulation(simulationId, {
            status: 'completed',
            endedAt: new Date()
          });

          activeSimulations.delete(simulationId);
          resolve();
        } else {
          // Simulation failed unexpectedly
          await storage.updateSimulation(simulationId, {
            status: 'error',
            endedAt: new Date()
          });

          activeSimulations.delete(simulationId);
          reject(new Error(`Python process exited with code ${code}`));
        }
      });

      // Handle process errors
      pythonProcess.on('error', async (error) => {
        console.error('Failed to start Python process:', error);
        await storage.updateSimulation(simulationId, {
          status: 'error',
          endedAt: new Date()
        });
        activeSimulations.delete(simulationId);
        reject(error);
      });

      // Store process reference for potential cancellation
      activeSimulations.set(simulationId, { config, status: 'running', process: pythonProcess });
    });
  };

  // Start simulation
  app.post("/api/simulation/start", async (req, res) => {
    try {
      const config = simulationConfigSchema.parse(req.body);
      
      // Check if we have 5 or more simulations - if so, delete the oldest non-running one
      const count = await storage.countSimulations();
      if (count >= 5) {
        const deleted = await storage.deleteOldestSimulation();
        
        // If we couldn't delete anything (all 5 are running), reject the request
        if (!deleted) {
          return res.status(409).json({ 
            error: "Cannot start new simulation: 5 simulations are already running. Please wait for one to complete or pause an existing simulation first." 
          });
        }
      }
      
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
    
    // Stop the active simulation and kill Python process
    if (activeSimulations.has(id)) {
      const sim = activeSimulations.get(id);
      if (sim?.process) {
        sim.process.kill('SIGTERM');
      }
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

  // Resume simulation
  app.post("/api/simulation/:id/resume", async (req, res) => {
    const id = req.params.id;
    
    const simulation = await storage.getSimulation(id);
    if (!simulation) {
      return res.status(404).json({ error: "Simulation not found" });
    }

    // Get the config from active simulations or use defaults
    const activeSim = activeSimulations.get(id);
    const config = activeSim?.config || {
      rounds: simulation.totalRounds || 5,
      speed: 'normal',
      detectionSensitivity: 'medium',
      cheatingProbability: 0.3
    };
    
    // Get last event to determine current round (find max round number)
    const events = await storage.getGameEvents(id);
    const currentRound = events.reduce((max, event) => {
      return event.roundNumber && event.roundNumber > max ? event.roundNumber : max;
    }, 0);

    // Update status to running
    await storage.updateSimulation(id, {
      status: 'running'
    });
    
    // Resume simulation from where it paused
    // Start from NEXT round since current round already has cards dealt and displayed
    const resumeState = {
      startRound: currentRound + 1, // Resume from next round (current round already completed visually)
      playerScore: simulation.playerScore || 0,
      cheaterScore: simulation.cheaterScore || 0,
      cheatingIncidents: simulation.cheatingIncidents || 0
    };

    // Restart simulation asynchronously with resume state
    runSimulation(id, config, resumeState).catch(console.error);

    res.json({ ...simulation, status: 'running' });
  });

  // Reset/Stop simulation
  app.post("/api/simulation/:id/reset", async (req, res) => {
    const id = req.params.id;
    
    // Stop the active simulation and kill Python process
    if (activeSimulations.has(id)) {
      const sim = activeSimulations.get(id);
      if (sim?.process) {
        sim.process.kill('SIGTERM');
      }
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
