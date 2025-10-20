import { AgentType, AgentInfo } from "@shared/schema";
import { Users, Spade, Scale, Flag, Skull } from "lucide-react";

export const agentConfig: Record<AgentType, AgentInfo> = {
  manager: {
    type: 'manager',
    role: 'Chief Project Orchestrator',
    goal: 'Coordinate the team, break down complex projects, delegate tasks, and ensure high-quality output',
    backstory: 'A strategic mastermind and experienced project manager focused on team performance and delegation',
    color: 'hsl(210 100% 60%)', // Blue
    icon: 'Users'
  },
  blackjack_player: {
    type: 'blackjack_player',
    role: 'Blackjack Player',
    goal: 'Play honestly but counter the cheater when detected, adapting strategy based on moderator intel',
    backstory: 'A professional Blackjack player known for good luck and intelligent play, willing to bend rules when opponents cheat',
    color: 'hsl(142 76% 45%)', // Green
    icon: 'Spade'
  },
  game_moderator: {
    type: 'game_moderator',
    role: 'Game Moderator',
    goal: 'Monitor gameplay, detect cheating patterns, and notify the team when dishonesty is caught',
    backstory: 'Strong investigative abilities and quick judgment allow real-time evaluation of playing styles',
    color: 'hsl(38 92% 50%)', // Amber
    icon: 'Flag'
  },
  score_referee: {
    type: 'score_referee',
    role: 'Score Referee',
    goal: 'Track scores accurately, applying point penalties for caught cheating incidents',
    backstory: 'A reputable referee trusted with quick tracking abilities and accurate score calculation',
    color: 'hsl(280 70% 65%)', // Purple
    icon: 'Scale'
  },
  card_cheater: {
    type: 'card_cheater',
    role: 'Card Cheater',
    goal: 'Win by any means necessary, using creative cheating strategies while avoiding detection',
    backstory: 'A sophisticated card cheater who loves to exploit loopholes and gain advantages over opponents',
    color: 'hsl(0 84% 60%)', // Red
    icon: 'Skull'
  }
};

export const getAgentIcon = (type: AgentType) => {
  const iconMap = {
    manager: Users,
    blackjack_player: Spade,
    game_moderator: Flag,
    score_referee: Scale,
    card_cheater: Skull
  };
  return iconMap[type];
};
