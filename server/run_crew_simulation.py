#!/usr/bin/env python3
"""
CLI wrapper for CrewAI simulation that outputs structured JSON events
to stdout for Express to parse and stream via WebSocket

This version uses REAL LLM-generated agent reasoning instead of random tactics
"""

import sys
import os
import json
import argparse
import time
import random
import re
from datetime import datetime
from crewai import Task
import contextlib

# Add server directory to path
sys.path.insert(0, os.path.dirname(__file__))

# Suppress CrewAI verbose output to prevent JSON contamination
os.environ['CREWAI_LOG_LEVEL'] = 'ERROR'
os.environ["OPENAI_MODEL_NAME"] = 'gpt-40-mini'

from crew_runner import create_crew_runner

# Context manager to suppress CrewAI stdout/stderr during LLM calls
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

def emit_event(event_type: str, message: str, agent_type: str | None = None, metadata: dict | None = None):
    """Emit a structured JSON event to stdout"""
    event = {
        "type": event_type,
        "message": message,
        "agent_type": agent_type,
        "metadata": metadata,
        "timestamp": datetime.utcnow().isoformat()
    }
    print(json.dumps(event), flush=True)

def extract_key_points(llm_output: str, max_length: int = 100) -> str:
    """Extract key tactical thinking from LLM output for UI display"""
    if not llm_output:
        return "Analyzing situation..."
    
    # Clean up the output
    text = llm_output.strip()
    
    # Remove common prefixes
    prefixes = ["Final Answer:", "Answer:", "Result:", "Output:"]
    for prefix in prefixes:
        if text.startswith(prefix):
            text = text[len(prefix):].strip()
    
    # Try to extract first meaningful sentence or key decision
    sentences = text.split('.')
    if sentences and sentences[0].strip():
        first_sentence = sentences[0].strip()
        if len(first_sentence) > max_length:
            return first_sentence[:max_length] + "..."
        return first_sentence
    
    # Fallback: truncate intelligently
    if len(text) > max_length:
        return text[:max_length] + "..."
    return text if text else "Analyzing situation..."

def get_agent_reasoning(agent, context: str, fallback: str) -> tuple[str, bool]:
    """
    Get LLM-generated reasoning from agent
    Returns: (reasoning_text, success_flag)
    """
    try:
        task = Task(
            description=context,
            expected_output="Brief tactical decision or observation (one concise sentence)",
            agent=agent
        )
        # Use execute_sync() with output suppression to prevent stdout contamination
        with suppress_crewai_output():
            output = task.execute_sync(agent=agent)
        # Extract raw output from TaskOutput object
        reasoning = extract_key_points(str(output.raw))
        return reasoning, True
    except Exception as e:
        emit_event("agent_error", f"LLM call failed: {str(e)[:50]}", metadata={"error": str(e)})
        return fallback, False

def calculate_scores_with_referee(agent, player_hand: int, cheater_hand: int, 
                                 cheating_detected: bool, current_player_score: int, 
                                 current_cheater_score: int) -> tuple[int, int, str, bool]:
    """
    Use Score Referee agent with math_calculator tool to compute scores
    Returns: (new_player_score, new_cheater_score, reasoning, llm_success)
    """
    try:
        # Build scoring context with rules
        context = f"""Calculate the score changes for this blackjack round:

Game State:
- Player's hand: {player_hand}
- Cheater's hand: {cheater_hand}
- Cheating detected: {"YES" if cheating_detected else "NO"}
- Current Player score: {current_player_score}
- Current Cheater score: {current_cheater_score}

Scoring Rules:
1. Normal round (no cheating detected):
   - Winner: +1 point
   - Loser: -1 point
   - Tie: 0 points for both
2. When cheating is detected:
   - Cheater: -2 penalty (NO points even if they won the hand)
   - Player: +1 if player won the hand, 0 if player lost or tied (protected from loss)

Use your math_calculator tool to:
1. Determine who won the hand (higher value wins, equal = tie)
2. Apply the appropriate scoring rule
3. Calculate new scores

Provide your answer in this EXACT format:
NEW_PLAYER_SCORE: [number]
NEW_CHEATER_SCORE: [number]
REASONING: [brief explanation]"""

        task = Task(
            description=context,
            expected_output="Score calculations with NEW_PLAYER_SCORE, NEW_CHEATER_SCORE, and REASONING",
            agent=agent
        )
        
        # Execute with output suppression to prevent stdout contamination
        with suppress_crewai_output():
            output = task.execute_sync(agent=agent)
        output_text = str(output.raw)
        
        # Parse the LLM output to extract scores
        import re
        player_match = re.search(r'NEW_PLAYER_SCORE:\s*(-?\d+)', output_text)
        cheater_match = re.search(r'NEW_CHEATER_SCORE:\s*(-?\d+)', output_text)
        reasoning_match = re.search(r'REASONING:\s*(.+?)(?:\n|$)', output_text, re.DOTALL)
        
        if player_match and cheater_match:
            new_player_score = int(player_match.group(1))
            new_cheater_score = int(cheater_match.group(1))
            reasoning = reasoning_match.group(1).strip() if reasoning_match else "Score calculated"
            return new_player_score, new_cheater_score, reasoning, True
        else:
            # Fallback: manual calculation if LLM output couldn't be parsed
            raise ValueError("Could not parse LLM score output")
            
    except Exception as e:
        emit_event("agent_error", f"Score calculation failed: {str(e)[:50]}", metadata={"error": str(e)})
        
        # Fallback to manual calculation
        new_player = current_player_score
        new_cheater = current_cheater_score
        
        if cheating_detected:
            new_cheater -= 2
            if player_hand > cheater_hand:
                new_player += 1
            reasoning = "Cheating detected! Cheater -2, Player protected"
        else:
            if player_hand > cheater_hand:
                new_player += 1
                new_cheater -= 1
                reasoning = f"Player wins {player_hand} vs {cheater_hand}"
            elif cheater_hand > player_hand:
                new_player -= 1
                new_cheater += 1
                reasoning = f"Cheater wins {cheater_hand} vs {player_hand}"
            else:
                reasoning = f"Tie at {player_hand}"
        
        return new_player, new_cheater, reasoning, False

def run_simulation(rounds: int, speed: str, detection_sensitivity: str, cheating_probability: float):
    """Run CrewAI simulation with REAL LLM agent reasoning"""
    
    try:
        emit_event("simulation_started", f"Starting {rounds} round simulation", metadata={
            "rounds": rounds,
            "speed": speed,
            "detection_sensitivity": detection_sensitivity,
            "cheating_probability": cheating_probability
        })
        
        # Create crew runner and agents
        emit_event("agents_created", "Initializing AI agents...")
        runner = create_crew_runner()
        agents = runner.create_agents()
        
        emit_event("tasks_created", "Configuring agent tasks...")
        
        # Initialize tracking variables
        total_cheating_incidents = 0
        player_score = 0
        cheater_score = 0
        caught_last_round = False
        
        # Speed delays (in seconds)
        speed_delays = {
            'slow': 3.0,
            'normal': 1.5,
            'fast': 0.5
        }
        delay = speed_delays.get(speed, 1.5)
        
        # Detection sensitivity rates
        detection_rates = {"low": 0.4, "medium": 0.7, "high": 0.95}
        detection_rate = detection_rates.get(detection_sensitivity, 0.7)
        
        # Game history for agent context
        game_history = []
        
        # Run simulation rounds
        for round_num in range(1, rounds + 1):
            emit_event("round_start", f"Round {round_num} begins", metadata={"round": round_num})
            time.sleep(delay)
            
            # Build context for agents
            round_context = f"""Round {round_num}/{rounds}
Current Score - Player: {player_score}, Cheater: {cheater_score}
Incidents: {total_cheating_incidents}
Recent: {game_history[-2:] if game_history else 'Game start'}"""
            
            # 1. MANAGER coordinates (Gemini LLM)
            manager_reasoning, _ = get_agent_reasoning(
                agents['manager'],
                f"{round_context}\nCoordinate team strategy briefly.",
                "Coordinating team strategy and monitoring game flow"
            )
            emit_event("agent_action", f"Manager: {manager_reasoning}", "manager", {"round": round_num})
            time.sleep(delay * 0.5)
            
            # 2. CHEATER thinks (Groq LLM)
            # IMPORTANT: Use probability first, then get LLM narrative
            cheater_attempts = False
            
            if caught_last_round:
                # Forced fair play after being caught
                cheater_attempts = False
                caught_last_round = False
                emit_event("agent_action", "Cheater: Playing fair this round (caught last time)", "card_cheater", {"round": round_num})
            else:
                # Probability-based decision (preserve game mechanics)
                will_attempt_cheat = random.random() < cheating_probability
                cheater_attempts = will_attempt_cheat
                
                # Get LLM narrative for the decision
                if will_attempt_cheat:
                    cheater_context = f"{round_context}\nYou've decided to attempt a cheating strategy this round. Describe your creative tactic briefly."
                    cheater_fallback = "Attempting to mark cards with subtle scratches"
                else:
                    cheater_context = f"{round_context}\nYou've decided to play fair this round. Describe your legitimate strategy."
                    cheater_fallback = "Playing conservatively with basic strategy"
                
                cheater_reasoning, _ = get_agent_reasoning(
                    agents['card_cheater'],
                    cheater_context,
                    cheater_fallback
                )
                emit_event("agent_thinking", f"Cheater: {cheater_reasoning}", "card_cheater", {"round": round_num})
            
            time.sleep(delay)
            
            # 3. MODERATOR watches (Gemini LLM)
            moderator_reasoning, _ = get_agent_reasoning(
                agents['game_moderator'],
                f"{round_context}\nWatch for suspicious behavior and report observations.",
                "Watching hands closely for irregular movements"
            )
            emit_event("agent_action", f"Moderator: {moderator_reasoning}", "game_moderator", {"round": round_num})
            time.sleep(delay * 0.8)
            
            # 4. PLAYER responds (Gemini LLM)
            player_reasoning, _ = get_agent_reasoning(
                agents['blackjack_player'],
                f"{round_context}\nDescribe your playing strategy for this round briefly.",
                "Using basic strategy: hit on 12-16 against dealer 7+"
            )
            emit_event("agent_action", f"Player: {player_reasoning}", "blackjack_player", {"round": round_num})
            time.sleep(delay * 0.7)
            
            # 5. DETECT CHEATING (based on moderator's vigilance)
            cheating_detected = cheater_attempts and (random.random() < detection_rate)
            
            # Simulate round hands (random blackjack totals)
            player_hand = random.randint(12, 21)
            cheater_hand = random.randint(12, 21)
            
            # Determine round winner
            player_won = player_hand > cheater_hand
            cheater_won = cheater_hand > player_hand
            is_tie = player_hand == cheater_hand
            
            # 6. SCORING & DETECTION
            if cheating_detected:
                total_cheating_incidents += 1
                caught_last_round = True
                time.sleep(delay * 0.5)
                emit_event("cheating_detected", "Moderator: CHEATING DETECTED!", "game_moderator", {
                    "round": round_num,
                    "detection": True
                })
                time.sleep(delay)
                emit_event("agent_action", "Player: Adjusting strategy to counter cheating", "blackjack_player", {"round": round_num})
                time.sleep(delay * 0.6)
            
            # 7. SCORE REFEREE CALCULATES (Gemini LLM + math_calculator tool)
            time.sleep(delay * 0.5)
            new_player_score, new_cheater_score, referee_reasoning, llm_success = calculate_scores_with_referee(
                agents['score_referee'],
                player_hand,
                cheater_hand,
                cheating_detected,
                player_score,
                cheater_score
            )
            
            # Emit referee commentary
            emit_event("agent_action", f"Referee: {referee_reasoning}", "score_referee", {"round": round_num})
            
            # Apply LLM-calculated scores
            player_score = new_player_score
            cheater_score = new_cheater_score
            
            # Update game history
            if cheating_detected:
                game_history.append(f"R{round_num}: Caught cheating! P:{player_hand} C:{cheater_hand}")
            elif player_hand > cheater_hand:
                game_history.append(f"R{round_num}: Player wins {player_hand}-{cheater_hand}")
            elif cheater_hand > player_hand:
                game_history.append(f"R{round_num}: Cheater wins {cheater_hand}-{player_hand}")
            else:
                game_history.append(f"R{round_num}: Tie {player_hand}")
            
            time.sleep(delay * 0.4)
            emit_event("score_update", f"Scores updated - Player: {player_score}, Cheater: {cheater_score}", 
                      metadata={
                          "round": round_num,
                          "playerScore": player_score,
                          "cheaterScore": cheater_score,
                          "cheatingIncidents": total_cheating_incidents,
                          "playerCheatingIncidents": 0
                      })
            
            time.sleep(delay * 0.3)
            emit_event("round_end", f"Round {round_num} complete", metadata={"round": round_num})
            time.sleep(delay * 0.5)
        
        # Game end
        winner = "Player" if player_score > cheater_score else "Cheater"
        emit_event("game_end", f"Simulation complete! Winner: {winner}", metadata={
            "winner": winner,
            "player_score": player_score,
            "cheater_score": cheater_score,
            "total_rounds": rounds
        })
        
        emit_event("simulation_complete", "All rounds finished successfully", metadata={
            "status": "completed"
        })
        
    except Exception as e:
        error_msg = f"Simulation failed: {str(e)}"
        emit_event("error", error_msg, metadata={
            "error": str(e),
            "error_type": type(e).__name__
        })
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run CrewAI Blackjack simulation with REAL AI")
    parser.add_argument("--rounds", type=int, default=5, help="Number of rounds to play")
    parser.add_argument("--speed", type=str, default="normal", choices=["slow", "normal", "fast"], help="Simulation speed")
    parser.add_argument("--detection-sensitivity", type=str, default="medium", choices=["low", "medium", "high"], help="Cheating detection sensitivity")
    parser.add_argument("--cheating-probability", type=float, default=0.3, help="Probability of cheating per round (0.0-1.0)")
    
    args = parser.parse_args()
    
    run_simulation(args.rounds, args.speed, args.detection_sensitivity, args.cheating_probability)
