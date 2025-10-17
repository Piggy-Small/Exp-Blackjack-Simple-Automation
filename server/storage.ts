import { type SimulationRun, type GameEventType, type InsertSimulationRun, type InsertGameEvent } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Simulation runs
  createSimulation(data: InsertSimulationRun): Promise<SimulationRun>;
  getSimulation(id: string): Promise<SimulationRun | undefined>;
  updateSimulation(id: string, data: Partial<SimulationRun>): Promise<SimulationRun | undefined>;
  
  // Game events
  createGameEvent(event: InsertGameEvent): Promise<GameEventType>;
  getGameEvents(simulationId: string): Promise<GameEventType[]>;
}

export class MemStorage implements IStorage {
  private simulations: Map<string, SimulationRun>;
  private events: Map<string, GameEventType>;

  constructor() {
    this.simulations = new Map();
    this.events = new Map();
  }

  async createSimulation(data: InsertSimulationRun): Promise<SimulationRun> {
    const id = randomUUID();
    const simulation: SimulationRun = {
      id,
      startedAt: new Date(),
      endedAt: null,
      status: data.status || 'running',
      totalRounds: data.totalRounds || 0,
      playerScore: data.playerScore || 0,
      cheaterScore: data.cheaterScore || 0,
      cheatingIncidents: data.cheatingIncidents || 0,
    };
    this.simulations.set(id, simulation);
    return simulation;
  }

  async getSimulation(id: string): Promise<SimulationRun | undefined> {
    return this.simulations.get(id);
  }

  async updateSimulation(id: string, data: Partial<SimulationRun>): Promise<SimulationRun | undefined> {
    const existing = this.simulations.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...data };
    this.simulations.set(id, updated);
    return updated;
  }

  async createGameEvent(eventData: InsertGameEvent): Promise<GameEventType> {
    const id = randomUUID();
    const event: GameEventType = {
      id,
      timestamp: new Date(),
      simulationId: eventData.simulationId || null,
      eventType: eventData.eventType,
      agentType: eventData.agentType || null,
      roundNumber: eventData.roundNumber || null,
      message: eventData.message,
      metadata: eventData.metadata || null,
    };
    this.events.set(id, event);
    return event;
  }

  async getGameEvents(simulationId: string): Promise<GameEventType[]> {
    return Array.from(this.events.values())
      .filter((event) => event.simulationId === simulationId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }
}

export const storage = new MemStorage();
