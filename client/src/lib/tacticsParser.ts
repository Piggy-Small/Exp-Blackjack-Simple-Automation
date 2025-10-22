/**
 * Parses LLM output to detect cheating tactics and moderator suspicion levels
 */

export type CheatingTactic = 
  | 'card_marking' 
  | 'card_peeking' 
  | 'card_swapping' 
  | 'signaling' 
  | 'subtle_cheat'
  | 'honest'
  | null;

export interface TacticAnalysis {
  tactic: CheatingTactic;
  confidence: number;
  displayText: string;
}

export interface SuspicionAnalysis {
  level: number; // 0-100
  keywords: string[];
  isInvestigating: boolean;
}

/**
 * Parse cheater's strategy to detect the type of cheating tactic
 */
export function parseCheatingTactic(strategy: string): TacticAnalysis {
  const lowerStrategy = strategy.toLowerCase();
  
  // IMPORTANT: Check for honest play FIRST to avoid false positives
  // Honest indicators include "playing straight", "honest", "fair", "conservative"
  if (lowerStrategy.match(/\b(honest|honestly|fair|fairness|playing straight|play straight|conservative|basic strategy)\b/) && 
      !lowerStrategy.match(/\b(cheat|cheating|deceive|deceiving|trick|tricking|deceptive)\b/)) {
    return {
      tactic: 'honest',
      confidence: 0.95,
      displayText: 'Playing honestly'
    };
  }
  
  // Card marking indicators - very specific to avoid false positives
  if (lowerStrategy.match(/\b(mark|marking|marked|scratch|scratching|bend|bending|crimp|crimping)\b.*\b(card|cards)\b/)) {
    return {
      tactic: 'card_marking',
      confidence: 0.9,
      displayText: 'Marking cards'
    };
  }
  
  // Card peeking indicators - requires peek + card context
  if (lowerStrategy.match(/\b(peek|peeking|glimpse|glimpsing)\b.*\b(card|cards|deck)\b/)) {
    return {
      tactic: 'card_peeking',
      confidence: 0.85,
      displayText: 'Peeking at cards'
    };
  }
  
  // Card swapping indicators - very specific swap-related terms
  if (lowerStrategy.match(/\b(swap|swapping|switch|switching|replace|replacing|palm|palming)\b.*\b(card|cards)\b/)) {
    return {
      tactic: 'card_swapping',
      confidence: 0.9,
      displayText: 'Swapping cards'
    };
  }
  
  // Signaling indicators - communication-based cheating
  if (lowerStrategy.match(/\b(signal|signaling|cue|cueing|gesture|gesturing)\b/) &&
      lowerStrategy.match(/\b(cheat|cheating|assist|help|communicate)\b/)) {
    return {
      tactic: 'signaling',
      confidence: 0.8,
      displayText: 'Signaling moves'
    };
  }
  
  // Subtle/deceptive cheating - only if explicitly mentions cheating
  if (lowerStrategy.match(/\b(subtle|slight|sneaky|sly)\b/) &&
      lowerStrategy.match(/\b(cheat|cheating|deceive|deceiving|trick|tricking|deceptive|manipulation)\b/)) {
    return {
      tactic: 'subtle_cheat',
      confidence: 0.7,
      displayText: 'Subtle manipulation'
    };
  }
  
  // Explicit cheating without specific tactic
  if (lowerStrategy.match(/\b(cheat|cheating|deceive|deceiving|trick|tricking)\b/)) {
    return {
      tactic: 'subtle_cheat',
      confidence: 0.6,
      displayText: 'Attempting to cheat'
    };
  }
  
  // Default: unknown tactic (assume honest if ambiguous)
  return {
    tactic: null,
    confidence: 0,
    displayText: strategy.substring(0, 50) + (strategy.length > 50 ? '...' : '')
  };
}

/**
 * Parse moderator's findings to determine suspicion level
 */
export function parseModeratorSuspicion(findings: string): SuspicionAnalysis {
  const lowerFindings = findings.toLowerCase();
  let level = 0;
  const keywords: string[] = [];
  
  // Check for explicitly NEGATIVE/CLEAN findings FIRST - return 0 suspicion
  // Handles: "no cheating", "nothing suspicious", "all clear", etc.
  // NOTE: Use specific phrases to avoid false matches like "clear evidence"
  if (lowerFindings.match(/\b(no|not|nothing|none)\s+(cheating|suspicious|issues|problems|concerns)\b/) ||
      lowerFindings.match(/\b(all clear|looks clean|table (is |looks )?clean|fair play|honest play)\b/) ||
      lowerFindings.match(/\b(clean|clear)\b.*\b(so far|for now|currently)\b/)) {
    return {
      level: 0,
      keywords: [],
      isInvestigating: false
    };
  }
  
  // High suspicion indicators (70-100%) - ONLY if NOT negated
  // Must NOT be preceded by "no" or "not"
  if (lowerFindings.match(/(?<!no\s)(?<!not\s)\b(caught|cheating confirmed|evidence of cheating|proof of cheating|definite cheating)\b/)) {
    level = Math.max(level, 85);
    keywords.push('Evidence Found');
  }
  
  // Explicit "detected" without negation
  if (lowerFindings.match(/\b(cheating)\s+(detected|found|confirmed)\b/) &&
      !lowerFindings.match(/\b(no|not)\s+(cheating)\s+(detected|found|confirmed)\b/)) {
    level = Math.max(level, 85);
    keywords.push('Evidence Found');
  }
  
  if (lowerFindings.match(/\b(very suspicious|highly suspicious|extremely suspicious)\b/)) {
    level = Math.max(level, 75);
    keywords.push('High Suspicion');
  }
  
  // Medium suspicion indicators (40-70%) - ONLY if NOT negated
  if (lowerFindings.match(/\b(suspicious|unusual|odd|strange|questionable|concerning)\b/) &&
      !lowerFindings.match(/\b(no|not|nothing|none)\s+(suspicious|unusual|odd|strange|questionable|concerning)\b/)) {
    level = Math.max(level, 55);
    keywords.push('Suspicious Activity');
  }
  
  // Low-medium suspicion (20-40%) - watching/monitoring without explicit suspicion
  if (lowerFindings.match(/\b(watching closely|monitoring closely|tracking|observing)\b/) &&
      !lowerFindings.match(/\b(no|not|nothing)\s+(issues|problems|concerns|suspicious)\b/)) {
    level = Math.max(level, 35);
    keywords.push('Monitoring');
  }
  
  // General vigilance without specific suspicion - only show if investigating
  const isInvestigating = lowerFindings.match(/\b(investigating|examining|analyzing|scrutinizing|checking)\b/) !== null;
  
  if (isInvestigating && level === 0) {
    level = 20;
    keywords.push('Investigating');
  }
  
  return {
    level: Math.min(level, 100),
    keywords,
    isInvestigating
  };
}
