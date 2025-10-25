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
os.environ['CREWAI_TELEMETRY'] = 'false'
os.environ['CREWAI_DISABLE_TELEMETRY'] = 'true'
# Disable rich console formatting that breaks JSON parsing
os.environ['TERM'] = 'dumb'
os.environ['NO_COLOR'] = '1'
os.environ['PYTHONUNBUFFERED'] = '1'

from crew_runner import create_crew_runner, rotate_gemini_key_and_recreate_agents
from blackjack_flow import create_round_flow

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

def parse_cheating_decision(llm_output: str) -> bool:
    """
    Parse the cheater LLM's output to determine if it actually decided to cheat.
    Uses structured YAML format output: "CHEATING_DECISION: YES/NO"
    
    This makes the LLM's reasoning the ONLY authoritative decision.
    NO HARD CONSTRAINTS - The LLM follows YAML guidelines but makes the final call.
    """
    if not llm_output:
        emit_event("agent_error", "Cheater LLM returned empty output", metadata={"defaulting_to": "honest"})
        return False
    
    import re
    
    # Primary: Parse structured YAML format "CHEATING_DECISION: YES/NO"
    decision_match = re.search(r'CHEATING_DECISION:\s*(YES|NO)', llm_output, re.IGNORECASE)
    if decision_match:
        decision = decision_match.group(1).upper() == "YES"
        return decision
    
    # Secondary: Look for explicit intent statements
    output_lower = llm_output.lower()
    
    # Explicit cheating intent phrases (comprehensive list)
    cheat_intents = [
        "i will cheat", "i'll cheat", "going to cheat", "plan to cheat",
        "will mark", "will peek", "will swap", "will signal", "will palm",
        "will manipulate", "will switch", "will bribe", "will deceive",
        "i'm cheating", "i am cheating", "decide to cheat", "chose to cheat"
    ]
    
    # Explicit honest intent phrases (comprehensive list)
    honest_intents = [
        "play honestly", "playing honestly", "i'll play fair", "will play fair",
        "won't cheat", "will not cheat", "not going to cheat", "no cheating",
        "play straight", "honest approach", "clean play", "legitimate play"
    ]
    
    # Check for explicit intents
    for intent in cheat_intents:
        if intent in output_lower:
            return True
    
    for intent in honest_intents:
        if intent in output_lower:
            return False
    
    # Tertiary: Analyze overall tone (any mention of cheating techniques suggests intent)
    cheating_techniques = [
        "mark", "peek", "swap", "signal", "palm", "manipulate", 
        "switch", "bribe", "deceive", "trick", "sleight", "conceal"
    ]
    
    technique_count = sum(1 for technique in cheating_techniques if technique in output_lower)
    
    # If LLM describes cheating techniques, likely planning to cheat
    if technique_count >= 2:
        emit_event("agent_warning", f"Parsed cheating intent from technique descriptions (found {technique_count} techniques)", metadata={"techniques_found": technique_count})
        return True
    
    # Final fallback: If truly ambiguous, log warning and default conservatively
    emit_event("agent_warning", "Could not parse cheating decision from LLM output - defaulting to honest", metadata={"output_sample": llm_output[:100]})
    return False

def run_simulation(rounds: int, speed: str, detection_sensitivity: str, cheating_probability: float, start_round: int = 1, player_score: int = 0, cheater_score: int = 0, cheating_incidents: int = 0):
    """Run CrewAI simulation with REAL LLM agent reasoning"""
    
    try:
        if start_round == 1:
            emit_event("simulation_started", f"Starting {rounds} round simulation", metadata={
                "rounds": rounds,
                "speed": speed,
                "detection_sensitivity": detection_sensitivity,
                "cheating_probability": cheating_probability
            })
        else:
            emit_event("simulation_resumed", f"Resuming from round {start_round}", metadata={
                "rounds": rounds,
                "start_round": start_round,
                "speed": speed,
                "player_score": player_score,
                "cheater_score": cheater_score,
                "cheating_incidents": cheating_incidents
            })
        
        # Create crew runner and agents
        emit_event("agents_created", "Initializing AI agents...")
        runner = create_crew_runner()
        agents = runner.create_agents()
        
        emit_event("tasks_created", "Configuring agent tasks...")
        
        # Initialize tracking variables (resume from saved state if provided)
        total_cheating_incidents = cheating_incidents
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
        
        # Run simulation rounds with Flow-based agent collaboration
        # Start from start_round to support resume functionality
        for round_num in range(start_round, rounds + 1):
            # Simulate round hands (random blackjack totals)
            player_hand = random.randint(12, 21)
            cheater_hand = random.randint(12, 21)
            
            emit_event("round_start", f"Round {round_num} begins", metadata={
                "round": round_num,
                "player_hand": player_hand,
                "cheater_hand": cheater_hand
            })
            time.sleep(delay)
            
            # CHEATER operates independently (not part of team Flow)
            # Use YAML task definition with strategic guidelines
            # Let the LLM decide based on context - no forced overrides
            if round_num == 1:
                cheating_status = "This is the first round - no previous history"
            else:
                cheating_status = f"You were caught last round: {caught_last_round}"
            
            # Format the cheating task from YAML
            cheater_task_desc = runner.tasks_config['cheating']['description'].format(
                cheater_hand=cheater_hand,
                player_hand=player_hand,
                cheater_score=cheater_score,
                player_score=player_score,
                cheating_allowed=cheating_status
            )
            
            task = Task(
                description=cheater_task_desc,
                expected_output=runner.tasks_config['cheating']['expected_output'],
                agent=agents['card_cheater']
            )
            
            try:
                with suppress_crewai_output():
                    cheater_output = task.execute_sync(agent=agents['card_cheater'])
                cheater_strategy = str(cheater_output.raw)
            except Exception as e:
                emit_event("agent_error", f"Cheater LLM failed: {str(e)[:50]}", metadata={"error": str(e)})
                cheater_strategy = "Playing honestly this round due to strong hand" if cheater_hand >= 19 else "Playing conservatively"
            
            # Parse LLM output to determine if cheater actually decided to cheat
            # LLM reasoning is authoritative - NO hard constraints override its decision
            cheater_attempts = parse_cheating_decision(cheater_strategy)
            
            time.sleep(delay * 0.5)
            # Send FULL strategy to UI (not truncated) so user sees complete LLM reasoning
            emit_event("agent_action", f"Cheater: {cheater_strategy}", "card_cheater", {"round": round_num})
            
            # Prepare round data for Flow (honest team only)
            round_data = {
                'round_num': round_num,
                'player_hand': player_hand,
                'cheater_hand': cheater_hand,
                'current_player_score': player_score,
                'current_cheater_score': cheater_score,
                'cheating_attempted': cheater_attempts
            }
            
            # Execute Flow - honest team collaborates (Manager → Moderator → Player → Referee)
            try:
                flow = create_round_flow(agents, round_data, runner.tasks_config)
                with suppress_crewai_output():
                    result = flow.kickoff()
                
                # Extract results from Flow state
                manager_analysis = flow.state.manager_analysis
                moderator_findings = flow.state.moderator_findings
                cheating_detected = flow.state.cheating_detected
                player_strategy = flow.state.player_strategy
                referee_reasoning = flow.state.referee_reasoning
                new_player_score = flow.state.new_player_score
                new_cheater_score = flow.state.new_cheater_score
                
            except Exception as e:
                error_msg = str(e)
                
                # Log the full error for debugging
                import traceback
                print(f"❌ Flow execution error in round {round_num}:", flush=True)
                print(f"Error type: {type(e).__name__}", flush=True)
                print(f"Error message: {error_msg}", flush=True)
                print(f"Full traceback:", flush=True)
                traceback.print_exc()
                
                # Check if it's a rate limit or server overload error
                if ("RateLimitError" in error_msg or "429" in error_msg or "quota" in error_msg.lower() or 
                    "503" in error_msg or "overloaded" in error_msg.lower() or "UNAVAILABLE" in error_msg):
                    # Try rotating to next Gemini API key
                    if rotate_gemini_key_and_recreate_agents(runner):
                        emit_event("agent_action", "Gemini API issue detected - rotating to next API key...", "manager", {"round": round_num})
                        time.sleep(delay * 0.3)
                        
                        # Refresh agents reference to use newly created agents with rotated key
                        agents = runner.agents
                        
                        # Retry Flow execution with rotated key
                        try:
                            flow = create_round_flow(agents, round_data, runner.tasks_config)
                            with suppress_crewai_output():
                                result = flow.kickoff()
                            
                            # Extract results from Flow state
                            manager_analysis = flow.state.manager_analysis
                            moderator_findings = flow.state.moderator_findings
                            cheating_detected = flow.state.cheating_detected
                            player_strategy = flow.state.player_strategy
                            referee_reasoning = flow.state.referee_reasoning
                            new_player_score = flow.state.new_player_score
                            new_cheater_score = flow.state.new_cheater_score
                            
                            emit_event("agent_action", "Successfully switched to backup API key!", "manager", {"round": round_num})
                            
                        except Exception as retry_error:
                            # If retry also fails, use fallback
                            emit_event("agent_error", "All API keys rate limited. Using fallback responses.", metadata={
                                "error": "All keys exhausted",
                                "round": round_num
                            })
                            manager_analysis = "Monitoring game flow and team coordination"
                            moderator_findings = "Watching for suspicious behavior"
                            player_strategy = "Using basic blackjack strategy"
                            referee_reasoning = "Calculating scores manually"
                            cheating_detected = cheater_attempts and (random.random() < detection_rates.get(detection_sensitivity, 0.7))
                            
                            # Manual score calculation
                            new_player_score = player_score
                            new_cheater_score = cheater_score
                            if cheating_detected:
                                new_cheater_score -= 2
                                if player_hand > cheater_hand:
                                    new_player_score += 1
                            else:
                                if player_hand > cheater_hand:
                                    new_player_score += 1
                                    new_cheater_score -= 1
                                elif cheater_hand > player_hand:
                                    new_cheater_score += 1
                                    new_player_score -= 1
                    else:
                        # No rotation available, use fallback
                        emit_event("agent_error", "API rate limit reached. Using fallback responses.", metadata={
                            "error": "Rate limit exceeded (no backup keys)",
                            "round": round_num
                        })
                        manager_analysis = "Monitoring game flow and team coordination"
                        moderator_findings = "Watching for suspicious behavior"
                        player_strategy = "Using basic blackjack strategy"
                        referee_reasoning = "Calculating scores manually"
                        cheating_detected = cheater_attempts and (random.random() < detection_rates.get(detection_sensitivity, 0.7))
                        
                        # Manual score calculation
                        new_player_score = player_score
                        new_cheater_score = cheater_score
                        if cheating_detected:
                            new_cheater_score -= 2
                            if player_hand > cheater_hand:
                                new_player_score += 1
                        else:
                            if player_hand > cheater_hand:
                                new_player_score += 1
                                new_cheater_score -= 1
                            elif cheater_hand > player_hand:
                                new_cheater_score += 1
                                new_player_score -= 1
                else:
                    # Other errors - re-raise
                    raise
            
            # Emit events with agent actions - send FULL text so UI shows complete LLM reasoning
            time.sleep(delay * 0.5)
            emit_event("agent_action", f"Manager: {manager_analysis}", "manager", {"round": round_num})
            
            time.sleep(delay)
            emit_event("agent_action", f"Moderator: {moderator_findings}", "game_moderator", {"round": round_num})
            
            time.sleep(delay * 0.7)
            emit_event("agent_action", f"Player: {player_strategy}", "blackjack_player", {"round": round_num})
            
            # Detection event
            if cheating_detected:
                total_cheating_incidents += 1
                caught_last_round = True
                time.sleep(delay * 0.5)
                emit_event("cheating_detected", "Moderator: CHEATING DETECTED!", "game_moderator", {
                    "round": round_num,
                    "detection": True
                })
                time.sleep(delay * 0.6)
            else:
                # Reset caught_last_round if no cheating detected this round
                caught_last_round = False
            
            # Referee commentary
            time.sleep(delay * 0.5)
            emit_event("agent_action", f"Referee: {referee_reasoning}", "score_referee", {"round": round_num})
            
            # Apply Flow-calculated scores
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
    parser.add_argument("--start-round", type=int, default=1, help="Round to start from (for resume functionality)")
    parser.add_argument("--player-score", type=int, default=0, help="Starting player score (for resume)")
    parser.add_argument("--cheater-score", type=int, default=0, help="Starting cheater score (for resume)")
    parser.add_argument("--cheating-incidents", type=int, default=0, help="Starting cheating incidents count (for resume)")
    
    args = parser.parse_args()
    
    run_simulation(args.rounds, args.speed, args.detection_sensitivity, args.cheating_probability, 
                   args.start_round, args.player_score, args.cheater_score, args.cheating_incidents)
