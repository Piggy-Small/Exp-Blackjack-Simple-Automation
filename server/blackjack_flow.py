"""
CrewAI Flow for Blackjack Multi-Agent Collaboration (Honest Team)

This Flow orchestrates the HONEST team to work together:
1. Manager analyzes the round and provides strategic context
2. Moderator detects cheating (informed by Manager's analysis)
3. Player strategizes (receives Manager's coordination + Moderator's findings)
4. Referee calculates scores (receives context from Manager + Moderator findings)

Note: The Cheater agent operates INDEPENDENTLY outside the Flow
"""

from crewai import Flow, Agent, Task, Crew
from crewai.flow.flow import start, listen
from pydantic import BaseModel
from typing import Optional
import contextlib
import sys
import os

# Context manager to suppress CrewAI verbose output
@contextlib.contextmanager
def suppress_crewai_output():
    """Temporarily redirect stdout/stderr to /dev/null during CrewAI execution"""
    old_stdout = sys.stdout
    old_stderr = sys.stderr
    try:
        sys.stdout = open(os.devnull, 'w')
        sys.stderr = open(os.devnull, 'w')
        yield
    finally:
        sys.stdout.close()
        sys.stderr.close()
        sys.stdout = old_stdout
        sys.stderr = old_stderr


class RoundState(BaseModel):
    """State shared across honest team agents in the round"""
    round_num: int = 0
    player_hand: int = 0
    cheater_hand: int = 0
    current_player_score: int = 0
    current_cheater_score: int = 0
    cheating_attempted: bool = False
    
    # Agent outputs (passed between steps)
    manager_analysis: str = ""
    moderator_findings: str = ""
    cheating_detected: bool = False
    player_strategy: str = ""
    referee_reasoning: str = ""
    new_player_score: int = 0
    new_cheater_score: int = 0


class BlackjackRoundFlow(Flow[RoundState]):
    """
    Orchestrates a single Blackjack round with multi-agent collaboration
    """
    
    def __init__(self, agents: dict):
        """
        Initialize flow with pre-configured agents
        
        Args:
            agents: Dictionary containing honest team agents (manager, blackjack_player, 
                   game_moderator, score_referee). Cheater operates independently.
        """
        super().__init__()
        self.agents = agents
    
    @start()
    def manager_coordinates_round(self):
        """
        Step 1: Manager analyzes the round and coordinates the team
        Provides strategic context for other agents
        """
        context = f"""You are coordinating Round {self.state.round_num}.
        
Current Situation:
- Player hand: {self.state.player_hand}
- Cheater hand: {self.state.cheater_hand}
- Player score: {self.state.current_player_score}
- Cheater score: {self.state.current_cheater_score}
- Cheating attempted: {"YES" if self.state.cheating_attempted else "NO"}

Provide a brief strategic analysis to guide your team (Moderator, Player, Referee).
Focus on: What should the team watch for? Any patterns emerging?"""

        task = Task(
            description=context,
            expected_output="Brief strategic coordination message for the team",
            agent=self.agents['manager']
        )
        
        with suppress_crewai_output():
            output = task.execute_sync(agent=self.agents['manager'])
        
        analysis = str(output.raw)
        self.state.manager_analysis = analysis
        
        return {
            "manager_analysis": analysis,
            "round_num": self.state.round_num
        }
    
    @listen(manager_coordinates_round)
    def moderator_detects_cheating(self, manager_output):
        """
        Step 2: Moderator checks for cheating, informed by Manager's analysis
        """
        context = f"""Round {manager_output['round_num']} - Cheating Detection

Manager's Analysis: {manager_output['manager_analysis']}

Game State:
- Player hand: {self.state.player_hand}
- Cheater hand: {self.state.cheater_hand}
- Cheating was attempted: {"YES" if self.state.cheating_attempted else "NO"}

Based on the Manager's guidance, assess if cheating occurred.
If cheating was attempted, did you detect it? Provide your findings."""

        task = Task(
            description=context,
            expected_output="Cheating detection findings (detected or not detected)",
            agent=self.agents['game_moderator']
        )
        
        with suppress_crewai_output():
            output = task.execute_sync(agent=self.agents['game_moderator'])
        
        findings = str(output.raw)
        self.state.moderator_findings = findings
        
        # Parse detection result (simplified - in real scenario, use more robust parsing)
        detected = "detected" in findings.lower() and "not detected" not in findings.lower()
        self.state.cheating_detected = detected
        
        return {
            "findings": findings,
            "detected": detected,
            "manager_analysis": manager_output['manager_analysis']
        }
    
    @listen(moderator_detects_cheating)
    def player_strategizes(self, moderator_output):
        """
        Step 3: Player develops strategy based on Manager coordination + Moderator findings
        """
        context = f"""Round {self.state.round_num} - Your Turn

Manager's Guidance: {moderator_output['manager_analysis']}
Moderator's Findings: {moderator_output['findings']}

Your Hand: {self.state.player_hand}
Opponent's Hand: {self.state.cheater_hand}
Current Scores: You {self.state.current_player_score}, Opponent {self.state.current_cheater_score}

Develop your strategy for this round. How do you respond?"""

        task = Task(
            description=context,
            expected_output="Your strategic response for this round",
            agent=self.agents['blackjack_player']
        )
        
        with suppress_crewai_output():
            output = task.execute_sync(agent=self.agents['blackjack_player'])
        
        strategy = str(output.raw)
        self.state.player_strategy = strategy
        
        return strategy
    
    @listen(moderator_detects_cheating)
    def referee_calculates_scores(self, moderator_output):
        """
        Step 4: Referee calculates scores with full context from Manager + Moderator
        """
        context = f"""Calculate scores for Round {self.state.round_num}

STEP 1 - Hand Comparison (DO THIS FIRST):
Player Hand Value: {self.state.player_hand}
Cheater Hand Value: {self.state.cheater_hand}
Determine Winner: Compare these exact numbers - higher value wins

STEP 2 - Review Context:
Manager's Analysis: {moderator_output['manager_analysis']}
Moderator's Findings: {moderator_output['findings']}
Cheating Detected: {"YES" if moderator_output['detected'] else "NO"}
Current Player Score: {self.state.current_player_score}
Current Cheater Score: {self.state.current_cheater_score}

STEP 3 - Apply Scoring Rules:
Normal Round (no cheating detected):
- Winner: +1 point
- Loser: -1 point
- Tie: 0 points for both

Cheating Detected:
- Cheater: -2 points (always, regardless of hand outcome)
- Player: +1 if won the hand, 0 if lost or tied

STEP 4 - Calculate New Scores:
Use your math_calculator tool to compute the new total scores.

Provide answer in EXACT format:
PLAYER_HAND: {self.state.player_hand}
CHEATER_HAND: {self.state.cheater_hand}
HAND_WINNER: [PLAYER or CHEATER or TIE]
CHEATING_DETECTED: {"YES" if moderator_output['detected'] else "NO"}
PLAYER_POINTS_CHANGE: [+1, 0, or -1]
CHEATER_POINTS_CHANGE: [+1, 0, -1, or -2]
NEW_PLAYER_SCORE: [number]
NEW_CHEATER_SCORE: [number]"""

        task = Task(
            description=context,
            expected_output="Score calculations in exact format with PLAYER_HAND, CHEATER_HAND, HAND_WINNER, CHEATING_DETECTED, PLAYER_POINTS_CHANGE, CHEATER_POINTS_CHANGE, NEW_PLAYER_SCORE, NEW_CHEATER_SCORE",
            agent=self.agents['score_referee']
        )
        
        with suppress_crewai_output():
            output = task.execute_sync(agent=self.agents['score_referee'])
        
        output_text = str(output.raw)
        
        # Debug: Print what the Referee actually said
        print(f"🔍 Referee LLM output: {output_text[:500]}", flush=True)
        
        # Parse scores - try multiple patterns to be flexible
        import re
        
        # Try exact format first
        player_match = re.search(r'NEW_PLAYER_SCORE:\s*(-?\d+)', output_text, re.IGNORECASE)
        cheater_match = re.search(r'NEW_CHEATER_SCORE:\s*(-?\d+)', output_text, re.IGNORECASE)
        
        # If that fails, try more flexible patterns
        if not player_match:
            player_match = re.search(r'player[^\d]*score[^\d]*[:\-\s]*(-?\d+)', output_text, re.IGNORECASE)
        if not cheater_match:
            cheater_match = re.search(r'cheater[^\d]*score[^\d]*[:\-\s]*(-?\d+)', output_text, re.IGNORECASE)
        
        # Extract reasoning
        reasoning_match = re.search(r'REASONING:\s*(.+?)(?:\n\n|$)', output_text, re.DOTALL | re.IGNORECASE)
        
        if player_match and cheater_match:
            self.state.new_player_score = int(player_match.group(1))
            self.state.new_cheater_score = int(cheater_match.group(1))
            self.state.referee_reasoning = reasoning_match.group(1).strip() if reasoning_match else output_text[:200]
            print(f"✅ Successfully parsed Referee scores: Player={self.state.new_player_score}, Cheater={self.state.new_cheater_score}", flush=True)
        else:
            # Only fallback if parsing completely fails
            print(f"⚠️ Failed to parse Referee output, using fallback calculation", flush=True)
            print(f"Player match: {player_match}, Cheater match: {cheater_match}", flush=True)
            
            new_player = self.state.current_player_score
            new_cheater = self.state.current_cheater_score
            
            if moderator_output['detected']:
                new_cheater -= 2
                if self.state.player_hand > self.state.cheater_hand:
                    new_player += 1
            else:
                if self.state.player_hand > self.state.cheater_hand:
                    new_player += 1
                    new_cheater -= 1
                elif self.state.cheater_hand > self.state.player_hand:
                    new_cheater += 1
                    new_player -= 1
            
            self.state.new_player_score = new_player
            self.state.new_cheater_score = new_cheater
            self.state.referee_reasoning = "Score calculated (parsing failed - using fallback)"
        
        return {
            "new_player_score": self.state.new_player_score,
            "new_cheater_score": self.state.new_cheater_score,
            "reasoning": self.state.referee_reasoning
        }


def create_round_flow(agents: dict, round_data: dict) -> BlackjackRoundFlow:
    """
    Factory function to create and configure a BlackjackRoundFlow
    
    Args:
        agents: Dictionary of all 5 agents
        round_data: Game state for the round
    
    Returns:
        Configured BlackjackRoundFlow instance
    """
    flow = BlackjackRoundFlow(agents)
    
    # Initialize state with round data
    flow.state.round_num = round_data.get('round_num', 1)
    flow.state.player_hand = round_data.get('player_hand', 0)
    flow.state.cheater_hand = round_data.get('cheater_hand', 0)
    flow.state.current_player_score = round_data.get('current_player_score', 0)
    flow.state.current_cheater_score = round_data.get('current_cheater_score', 0)
    flow.state.cheating_attempted = round_data.get('cheating_attempted', False)
    
    return flow
