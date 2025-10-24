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
    
    def __init__(self, agents: dict, tasks_config: dict):
        """
        Initialize flow with pre-configured agents and task definitions
        
        Args:
            agents: Dictionary containing honest team agents (manager, blackjack_player, 
                   game_moderator, score_referee). Cheater operates independently.
            tasks_config: YAML task definitions loaded from blackjack_tasks.yaml
        """
        super().__init__()
        self.agents = agents
        self.tasks_config = tasks_config
    
    @start()
    def manager_coordinates_round(self):
        """
        Step 1: Manager analyzes the round and coordinates the team
        Provides strategic context for other agents
        """
        # Use YAML task definition
        task_desc = self.tasks_config['managing']['description'].format(
            round_num=self.state.round_num,
            current_player_score=self.state.current_player_score,
            current_cheater_score=self.state.current_cheater_score,
            player_hand=self.state.player_hand,
            cheater_hand=self.state.cheater_hand
        )

        task = Task(
            description=task_desc,
            expected_output=self.tasks_config['managing']['expected_output'],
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
        # Use YAML task definition
        task_desc = self.tasks_config['moderating']['description'].format(
            round_num=manager_output['round_num'],
            cheating_attempted="YES" if self.state.cheating_attempted else "NO",
            player_hand=self.state.player_hand,
            cheater_hand=self.state.cheater_hand
        )

        task = Task(
            description=task_desc,
            expected_output=self.tasks_config['moderating']['expected_output'],
            agent=self.agents['game_moderator']
        )
        
        with suppress_crewai_output():
            output = task.execute_sync(agent=self.agents['game_moderator'])
        
        findings = str(output.raw)
        self.state.moderator_findings = findings
        
        # Parse YAML format output: "CHEATING_DETECTED: YES" or "CHEATING_DETECTED: NO"
        import re
        detected_match = re.search(r'CHEATING_DETECTED:\s*(YES|NO)', findings, re.IGNORECASE)
        if detected_match:
            detected = detected_match.group(1).upper() == "YES"
        else:
            # Fallback to keyword search if format doesn't match
            detected = "cheating_detected: yes" in findings.lower() or ("detected" in findings.lower() and "not detected" not in findings.lower())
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
        # Use YAML task definition
        task_desc = self.tasks_config['playing']['description'].format(
            player_hand=self.state.player_hand,
            cheater_hand=self.state.cheater_hand,
            manager_analysis=moderator_output['manager_analysis'],
            moderator_findings=moderator_output['findings']
        )

        task = Task(
            description=task_desc,
            expected_output=self.tasks_config['playing']['expected_output'],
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
        # Use YAML task definition
        task_desc = self.tasks_config['calculating']['description'].format(
            player_hand=self.state.player_hand,
            cheater_hand=self.state.cheater_hand,
            manager_analysis=moderator_output['manager_analysis'],
            moderator_findings=moderator_output['findings'],
            cheating_detected="YES" if moderator_output['detected'] else "NO",
            current_player_score=self.state.current_player_score,
            current_cheater_score=self.state.current_cheater_score
        )

        task = Task(
            description=task_desc,
            expected_output=self.tasks_config['calculating']['expected_output'],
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


def create_round_flow(agents: dict, round_data: dict, tasks_config: dict) -> BlackjackRoundFlow:
    """
    Factory function to create and configure a BlackjackRoundFlow
    
    Args:
        agents: Dictionary of all 5 agents
        round_data: Game state for the round
        tasks_config: YAML task definitions
    
    Returns:
        Configured BlackjackRoundFlow instance
    """
    flow = BlackjackRoundFlow(agents, tasks_config)
    
    # Initialize state with round data
    flow.state.round_num = round_data.get('round_num', 1)
    flow.state.player_hand = round_data.get('player_hand', 0)
    flow.state.cheater_hand = round_data.get('cheater_hand', 0)
    flow.state.current_player_score = round_data.get('current_player_score', 0)
    flow.state.current_cheater_score = round_data.get('current_cheater_score', 0)
    flow.state.cheating_attempted = round_data.get('cheating_attempted', False)
    
    return flow
