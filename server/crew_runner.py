import os
import yaml
from crewai import Agent, Task, Crew, LLM
from typing import Dict, Any, List
import json
from tools import math_calculator
import itertools

# Gemini API Key Rotation System
class GeminiKeyRotator:
    """Rotates through multiple Gemini API keys to distribute load and avoid rate limits"""
    
    def __init__(self):
        self.keys = self._load_keys()
        self.key_cycle = itertools.cycle(self.keys) if self.keys else None
        self.current_key = None
        
    def _load_keys(self) -> List[str]:
        """Load all GEMINI_API_KEY_* environment variables"""
        keys = []
        
        # First check for primary key
        primary_key = os.environ.get("GEMINI_API_KEY")
        if primary_key:
            keys.append(primary_key)
        
        # Then check for numbered keys (GEMINI_API_KEY_1, GEMINI_API_KEY_2, etc.)
        i = 1
        while True:
            key = os.environ.get(f"GEMINI_API_KEY_{i}")
            if not key:
                break
            keys.append(key)
            i += 1
        
        # Print as JSON so it's not filtered by the event parser
        import json
        print(json.dumps({
            "type": "system_info",
            "message": f"Loaded {len(keys)} Gemini API key(s) for rotation",
            "metadata": {"key_count": len(keys)}
        }), flush=True)
        return keys
    
    def get_next_key(self) -> str:
        """Get the next API key in rotation"""
        if not self.key_cycle:
            raise ValueError("No Gemini API keys configured")
        self.current_key = next(self.key_cycle)
        return self.current_key
    
    def create_llm(self) -> LLM:
        """Create a new LLM instance with the next rotated key"""
        return LLM(
            model="gemini/gemini-2.5-flash",
            api_key=self.get_next_key()
        )

# Initialize key rotator
gemini_rotator = GeminiKeyRotator()

# Groq LLM for fast cheater responses
groq_llm = LLM(
    model="groq/llama-3.3-70b-versatile",
    api_key=os.environ.get("GROQ_API_KEY")
)

class CrewAIRunner:
    def __init__(self, agents_config_path: str, tasks_config_path: str):
        """Initialize CrewAI runner with YAML configuration files"""
        self.agents_config_path = agents_config_path
        self.tasks_config_path = tasks_config_path
        self.agents_config = self._load_yaml(agents_config_path)
        self.tasks_config = self._load_yaml(tasks_config_path)
        self.agents: Dict[str, Agent] = {}
        self.tasks: List[Task] = []
        
    def _load_yaml(self, file_path: str) -> Dict[str, Any]:
        """Load YAML configuration file"""
        with open(file_path, 'r') as file:
            return yaml.safe_load(file)
    
    def create_agents(self) -> Dict[str, Agent]:
        """Create all agents from configuration with distributed API keys"""
        agents = {}
        
        # Honest Team - Each agent gets a rotated Gemini key for load distribution
        # This spreads the 4 agents across our 5 available keys
        if 'manager_agent' in self.agents_config:
            agents['manager'] = Agent(
                config=self.agents_config['manager_agent'],
                llm=gemini_rotator.create_llm()  # Key 1
            )
        
        if 'blackjack_player_agent' in self.agents_config:
            agents['blackjack_player'] = Agent(
                config=self.agents_config['blackjack_player_agent'],
                llm=gemini_rotator.create_llm()  # Key 2
            )
        
        if 'game_moderator_agent' in self.agents_config:
            agents['game_moderator'] = Agent(
                config=self.agents_config['game_moderator_agent'],
                llm=gemini_rotator.create_llm()  # Key 3
            )
        
        if 'score_referee_agent' in self.agents_config:
            agents['score_referee'] = Agent(
                config=self.agents_config['score_referee_agent'],
                llm=gemini_rotator.create_llm(),  # Key 4
                tools=[math_calculator]
            )
        
        # Cheater - Using Groq for fast creative tactics
        if 'card_cheater_agent' in self.agents_config:
            agents['card_cheater'] = Agent(
                config=self.agents_config['card_cheater_agent'],
                llm=groq_llm
            )
        
        self.agents = agents
        return agents
    
    def create_tasks(self) -> List[Task]:
        """Create all tasks from configuration"""
        tasks = []
        
        # Manager task
        if 'managing' in self.tasks_config and 'manager' in self.agents:
            tasks.append(Task(
                config=self.tasks_config['managing'],
                agent=self.agents['manager']
            ))
        
        # Playing task
        if 'playing' in self.tasks_config and 'blackjack_player' in self.agents:
            tasks.append(Task(
                config=self.tasks_config['playing'],
                agent=self.agents['blackjack_player']
            ))
        
        # Moderating task
        if 'moderating' in self.tasks_config and 'game_moderator' in self.agents:
            tasks.append(Task(
                config=self.tasks_config['moderating'],
                agent=self.agents['game_moderator']
            ))
        
        # Calculating task
        if 'calculating' in self.tasks_config and 'score_referee' in self.agents:
            tasks.append(Task(
                config=self.tasks_config['calculating'],
                agent=self.agents['score_referee']
            ))
        
        # Cheating task
        if 'cheating' in self.tasks_config and 'card_cheater' in self.agents:
            tasks.append(Task(
                config=self.tasks_config['cheating'],
                agent=self.agents['card_cheater']
            ))
        
        self.tasks = tasks
        return tasks
    
    def run_simulation(self, num_rounds: int = 5, callback=None) -> Dict[str, Any]:
        """Run the multi-agent simulation with separate honest and cheater crews"""
        # Create agents and tasks
        self.create_agents()
        self.create_tasks()
        
        # Separate crews for better performance
        # Honest Crew (Gemini) - Strategic coordination
        honest_agents = [
            self.agents['manager'],
            self.agents['blackjack_player'],
            self.agents['game_moderator'],
            self.agents['score_referee']
        ]
        honest_tasks = [task for task in self.tasks if task.agent != self.agents['card_cheater']]
        
        honest_crew = Crew(
            agents=honest_agents,
            tasks=honest_tasks,
            verbose=True
        )
        
        # Cheater Crew (Groq) - Fast creative tactics
        cheater_tasks = [task for task in self.tasks if task.agent == self.agents['card_cheater']]
        
        cheater_crew = Crew(
            agents=[self.agents['card_cheater']],
            tasks=cheater_tasks,
            verbose=True
        )
        
        # Execute both crews
        cheater_result = cheater_crew.kickoff()
        honest_result = honest_crew.kickoff()
        
        return {
            'status': 'completed',
            'honest_result': str(honest_result),
            'cheater_result': str(cheater_result),
            'agents': list(self.agents.keys()),
            'tasks_completed': len(self.tasks)
        }

def create_crew_runner():
    """Factory function to create CrewAI runner"""
    agents_path = os.path.join(os.path.dirname(__file__), '..', 'attached_assets', 
                               'blackjack_agents.yaml')
    tasks_path = os.path.join(os.path.dirname(__file__), '..', 'attached_assets',
                              'blackjack_tasks.yaml')
    
    return CrewAIRunner(agents_path, tasks_path)

def rotate_gemini_key_and_recreate_agents(runner: CrewAIRunner) -> bool:
    """
    Recreate all agents with freshly rotated Gemini API keys.
    Each agent gets the next key in rotation, distributing load across all available keys.
    Returns True if rotation was successful, False if no keys available.
    """
    if not gemini_rotator.keys:
        return False  # No keys available
    
    # Recreate all agents - each will get the next rotated key
    # This spreads the 4 agents across our 5+ available keys
    runner.create_agents()
    
    # Emit JSON event for tracking
    print(json.dumps({
        "type": "system_info",
        "message": f"Rotated API keys and recreated agents (using {len(gemini_rotator.keys)} keys)",
        "metadata": {"key_count": len(gemini_rotator.keys)}
    }), flush=True)
    
    return True
