import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Agent types
export const agentTypes = ['manager', 'blackjack_player', 'game_moderator', 'score_referee', 'card_cheater'] as const;
export type AgentType = typeof agentTypes[number];

// Game event types
export const eventTypes = [
  'game_start',
  'round_start', 
  'agent_action',
  'cheating_detected',
  'score_update',
  'round_end',
  'game_end'
] as const;
export type EventType = typeof eventTypes[number];

// Agent status
export const agentStatuses = ['idle', 'thinking', 'acting', 'waiting'] as const;
export type AgentStatus = typeof agentStatuses[number];

// Simulation runs table
export const simulationRuns = pgTable("simulation_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"),
  status: text("status").notNull(), // 'running', 'completed', 'failed'
  totalRounds: integer("total_rounds").default(0),
  playerScore: integer("player_score").default(0),
  cheaterScore: integer("cheater_score").default(0),
  cheatingIncidents: integer("cheating_incidents").default(0),
});

// Game events table
export const gameEvents = pgTable("game_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  simulationId: varchar("simulation_id").references(() => simulationRuns.id),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  eventType: text("event_type").notNull(),
  agentType: text("agent_type"),
  roundNumber: integer("round_number"),
  message: text("message").notNull(),
  metadata: jsonb("metadata"), // Additional event data
});

// TypeScript types for frontend
export interface GameState {
  simulationId: string | null;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  currentRound: number;
  playerScore: number;
  cheaterScore: number;
  cheatingIncidents: number;
  playerCheatingIncidents: number;
  agents: {
    [key in AgentType]: {
      status: AgentStatus;
      lastAction?: string;
      timestamp?: Date;
    }
  };
}

export interface GameEvent {
  id: string;
  simulationId: string;
  timestamp: Date;
  eventType: EventType;
  agentType?: AgentType;
  roundNumber?: number;
  message: string;
  metadata?: any;
}

export interface SimulationConfig {
  rounds: number;
  speed: 'slow' | 'normal' | 'fast';
  autoAdvance: boolean;
}

export interface AgentInfo {
  type: AgentType;
  role: string;
  goal: string;
  backstory: string;
  color: string;
  icon: string;
}

// Zod schemas for validation
export const insertSimulationRunSchema = createInsertSchema(simulationRuns).omit({
  id: true,
  startedAt: true,
});

export const insertGameEventSchema = createInsertSchema(gameEvents).omit({
  id: true,
  timestamp: true,
});

export const simulationConfigSchema = z.object({
  rounds: z.number().min(1).max(20).default(5),
  speed: z.enum(['slow', 'normal', 'fast']).default('normal'),
  autoAdvance: z.boolean().default(true),
  cheatingProbability: z.number().min(0).max(1).default(0.3), // 0-100% chance of cheating per round
  detectionSensitivity: z.enum(['low', 'medium', 'high']).default('medium'), // Detection accuracy
});

export type InsertSimulationRun = z.infer<typeof insertSimulationRunSchema>;
export type InsertGameEvent = z.infer<typeof insertGameEventSchema>;
export type SimulationConfigType = z.infer<typeof simulationConfigSchema>;
export type SimulationRun = typeof simulationRuns.$inferSelect;
export type GameEventType = typeof gameEvents.$inferSelect;
