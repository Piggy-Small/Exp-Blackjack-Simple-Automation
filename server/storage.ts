import { type SimulationRun, type GameEventType, type InsertSimulationRun, type InsertGameEvent, simulationRuns, gameEvents } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Simulation runs
  createSimulation(data: InsertSimulationRun): Promise<SimulationRun>;
  getSimulation(id: string): Promise<SimulationRun | undefined>;
  getAllSimulations(): Promise<SimulationRun[]>;
  updateSimulation(id: string, data: Partial<SimulationRun>): Promise<SimulationRun | undefined>;
  
  // Game events
  createGameEvent(event: InsertGameEvent): Promise<GameEventType>;
  getGameEvents(simulationId: string): Promise<GameEventType[]>;
}

export class DatabaseStorage implements IStorage {
  async createSimulation(data: InsertSimulationRun): Promise<SimulationRun> {
    const [simulation] = await db
      .insert(simulationRuns)
      .values(data)
      .returning();
    return simulation;
  }

  async getSimulation(id: string): Promise<SimulationRun | undefined> {
    const [simulation] = await db
      .select()
      .from(simulationRuns)
      .where(eq(simulationRuns.id, id));
    return simulation || undefined;
  }

  async getAllSimulations(): Promise<SimulationRun[]> {
    return await db
      .select()
      .from(simulationRuns)
      .orderBy(desc(simulationRuns.startedAt));
  }

  async updateSimulation(id: string, data: Partial<SimulationRun>): Promise<SimulationRun | undefined> {
    const [updated] = await db
      .update(simulationRuns)
      .set(data)
      .where(eq(simulationRuns.id, id))
      .returning();
    return updated || undefined;
  }

  async createGameEvent(eventData: InsertGameEvent): Promise<GameEventType> {
    const [event] = await db
      .insert(gameEvents)
      .values(eventData)
      .returning();
    return event;
  }

  async getGameEvents(simulationId: string): Promise<GameEventType[]> {
    return await db
      .select()
      .from(gameEvents)
      .where(eq(gameEvents.simulationId, simulationId))
      .orderBy(desc(gameEvents.timestamp));
  }
}

export const storage = new DatabaseStorage();
