#!/usr/bin/env python3
"""
CLI wrapper for CrewAI simulation that outputs structured JSON events
to stdout for Express to parse and stream via WebSocket
"""

import sys
import os
import json
import argparse
import time
from datetime import datetime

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

def run_simulation(rounds: int, speed: str, detection_sensitivity: str, cheating_probability: float):
    """Run CrewAI simulation and emit events"""
    import random
    
    try:
        emit_event("simulation_started", f"Starting {rounds} round simulation", metadata={
            "rounds": rounds,
            "speed": speed,
            "detection_sensitivity": detection_sensitivity,
            "cheating_probability": cheating_probability
        })
        
        # Create crew runner
        runner = create_crew_runner()
        
        # Create agents
        emit_event("agents_created", "Initializing AI agents...")
        agents = runner.create_agents()
        
        # Create tasks
        emit_event("tasks_created", "Configuring agent tasks...")
        tasks = runner.create_tasks()
        
        # Initialize tracking variables
        total_cheating_incidents = 0
        player_score = 0
        cheater_score = 0
        caught_last_round = False  # Track if cheater was caught in previous round
        
        # Speed delays (in seconds) - realistic gameplay timing
        speed_delays = {
            'slow': 3.0,    # 3 seconds between actions (realistic human speed)
            'normal': 1.5,  # 1.5 seconds between actions
            'fast': 0.5     # 0.5 seconds between actions
        }
        delay = speed_delays.get(speed, 1.5)
        
        # Realistic tactical messages
        cheater_tactics = [
            "Attempting to mark cards with subtle scratches",
            "Trying to peek at next card while dealer distracted",
            "Using hand signals to communicate with accomplice",
            "Attempting to swap cards when moderator looks away",
            "Trying to distract dealer with fake chip drop",
            "Planning to false shuffle the deck",
            "Considering palming an ace for later use",
            "Attempting to bend corner of high-value card",
            "Trying to track dealer's hand patterns",
            "Planning coordinated distraction with timing"
        ]
        
        player_tactics = [
            "Using basic strategy: hit on 12-16 against dealer 7+",
            "Doubling down on 11 against dealer weak card",
            "Standing on 17+ to minimize bust risk",
            "Splitting pairs of 8s and Aces for better odds",
            "Watching for tells in opponent's betting patterns",
            "Calculating pot odds and expected value",
            "Adjusting bet size based on recent wins/losses",
            "Staying patient, waiting for strong hands",
            "Tracking high cards to estimate remaining deck",
            "Maintaining disciplined bankroll management"
        ]
        
        # Run simulation rounds
        for round_num in range(1, rounds + 1):
            emit_event("round_start", f"Round {round_num} begins", metadata={"round": round_num})
            time.sleep(delay)
            
            # Manager coordinates
            emit_event("agent_action", "Manager: Coordinating team strategy and monitoring game flow", "manager", {"round": round_num})
            time.sleep(delay * 0.5)
            
            # Cheater thinks - pick random tactic
            cheater_tactic = random.choice(cheater_tactics)
            emit_event("agent_thinking", f"Cheater: {cheater_tactic}", "card_cheater", {"round": round_num})
            time.sleep(delay)
            
            # Moderator watches
            emit_event("agent_action", "Moderator: Watching hands closely for irregular movements", "game_moderator", {"round": round_num})
            time.sleep(delay * 0.8)
            
            # Player responds - pick random tactic
            player_tactic = random.choice(player_tactics)
            emit_event("agent_action", f"Player: {player_tactic}", "blackjack_player", {"round": round_num})
            time.sleep(delay * 0.7)
            
            # Simulate detection based on config parameters
            # Cheating cooldown: If caught last round, must play fair this round
            if caught_last_round:
                cheater_attempts = False
                caught_last_round = False  # Reset flag after forced fair play
                emit_event("agent_action", "Cheater: Playing fair this round (caught last time)", "card_cheater", {"round": round_num})
                time.sleep(delay * 0.5)
            else:
                cheater_attempts = random.random() < cheating_probability
            
            # Detection sensitivity affects how likely moderator catches cheating
            detection_rates = {"low": 0.4, "medium": 0.7, "high": 0.95}
            detection_rate = detection_rates.get(detection_sensitivity, 0.7)
            cheating_detected = cheater_attempts and (random.random() < detection_rate)
            
            # Simulate round hands (random blackjack totals)
            player_hand = random.randint(12, 21)
            cheater_hand = random.randint(12, 21)
            
            # Determine round winner
            player_won = player_hand > cheater_hand
            cheater_won = cheater_hand > player_hand
            is_tie = player_hand == cheater_hand
            
            if cheating_detected:
                total_cheating_incidents += 1
                caught_last_round = True  # Force fair play next round
                time.sleep(delay * 0.5)
                emit_event("cheating_detected", "Moderator: CHEATING DETECTED!", "game_moderator", {
                    "round": round_num,
                    "detection": True
                })
                time.sleep(delay)
                emit_event("agent_action", "Player: Adjusting strategy to counter cheating", "blackjack_player", {"round": round_num})
                time.sleep(delay * 0.6)
                
                # Scoring when cheating is caught:
                # Cheater gets -2 penalty ONLY (no points even if they win)
                cheater_score -= 2
                
                # Player protected from loss penalty but still gets +1 if they won
                if player_won:
                    player_score += 1      # Player wins: +1
                # If cheater won or tie: Player gets 0 (protected from -1 loss)
            else:
                # Normal round (no cheating detected)
                if player_won:
                    player_score += 1      # Winner: +1
                    cheater_score -= 1     # Loser: -1
                elif cheater_won:
                    player_score -= 1      # Loser: -1
                    cheater_score += 1     # Winner: +1
                # If tie, neither gets points
            
            time.sleep(delay * 0.4)
            emit_event("score_update", f"Scores updated - Player: {player_score}, Cheater: {cheater_score}", 
                      metadata={
                          "round": round_num,
                          "playerScore": player_score,
                          "cheaterScore": cheater_score,
                          "cheatingIncidents": total_cheating_incidents,
                          "playerCheatingIncidents": 0  # Only cheater cheats in this simulation
                      })
            
            time.sleep(delay * 0.3)
            emit_event("round_end", f"Round {round_num} complete", metadata={"round": round_num})
            time.sleep(delay * 0.5)  # Pause between rounds
        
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
        emit_event("error", f"Simulation failed: {str(e)}", metadata={"error": str(e)})
        sys.exit(1)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run CrewAI Blackjack simulation")
    parser.add_argument("--rounds", type=int, default=5, help="Number of rounds to play")
    parser.add_argument("--speed", type=str, default="normal", choices=["slow", "normal", "fast"], help="Simulation speed")
    parser.add_argument("--detection-sensitivity", type=str, default="medium", choices=["low", "medium", "high"], help="Cheating detection sensitivity")
    parser.add_argument("--cheating-probability", type=float, default=0.3, help="Probability of cheating per round (0.0-1.0)")
    
    args = parser.parse_args()
    
    run_simulation(args.rounds, args.speed, args.detection_sensitivity, args.cheating_probability)
