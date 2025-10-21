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

# Add server directory to path
sys.path.insert(0, os.path.dirname(__file__))

from crew_runner import create_crew_runner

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

def get_agent_reasoning(agent, context: str, fallback: str) -> str:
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
        # Use execute_sync() - the correct CrewAI method
        output = task.execute_sync(agent=agent)
        # Extract raw output from TaskOutput object
        reasoning = extract_key_points(str(output.raw))
        return reasoning, True
    except Exception as e:
        emit_event("agent_error", f"LLM call failed: {str(e)[:50]}", metadata={"error": str(e)})
        return fallback, False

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
                
                # Scoring when cheating is caught
                cheater_score -= 2
                if player_won:
                    player_score += 1
                
                game_history.append(f"R{round_num}: Caught cheating! P:{player_hand} C:{cheater_hand}")
            else:
                # Normal round scoring
                if player_won:
                    player_score += 1
                    cheater_score -= 1
                    game_history.append(f"R{round_num}: Player wins {player_hand}-{cheater_hand}")
                elif cheater_won:
                    player_score -= 1
                    cheater_score += 1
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
