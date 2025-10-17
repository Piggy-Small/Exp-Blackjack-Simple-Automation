import os
import yaml
from crewai import Agent, Task, Crew, LLM
from typing import Dict, Any, List
import json

llm = LLM(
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
        """Create all agents from configuration"""
        agents = {}
        
        # Create manager agent
        if 'manager_agent' in self.agents_config:
            config = self.agents_config['manager_agent']
            agents['manager'] = Agent(
                role=config['role'],
                goal=config['goal'],
                backstory=config['backstory'],
                allow_delegation=config.get('allow_delegation', False),
                verbose=config.get('verbose', True),
                tools=config.get('tools', []),
                llm=llm
            )
        
        # Create blackjack player agent
        if 'blackjack_player_agent' in self.agents_config:
            config = self.agents_config['blackjack_player_agent']
            agents['blackjack_player'] = Agent(
                role=config['role'],
                goal=config['goal'],
                backstory=config['backstory'],
                allow_delegation=config.get('allow_delegation', False),
                verbose=config.get('verbose', True),
                llm=llm
            )
        
        # Create game moderator agent
        if 'game_moderator_agent' in self.agents_config:
            config = self.agents_config['game_moderator_agent']
            agents['game_moderator'] = Agent(
                role=config['role'],
                goal=config['goal'],
                backstory=config['backstory'],
                allow_delegation=config.get('allow_delegation', False),
                verbose=config.get('verbose', True),
                llm=llm
            )
        
        # Create score referee agent
        if 'score_referee_agent' in self.agents_config:
            config = self.agents_config['score_referee_agent']
            agents['score_referee'] = Agent(
                role=config['role'],
                goal=config['goal'],
                backstory=config['backstory'],
                allow_delegation=config.get('allow_delegation', False),
                verbose=config.get('verbose', True),
                llm=llm
            )
        
        # Create card cheater agent
        if 'card_cheater_agent' in self.agents_config:
            config = self.agents_config['card_cheater_agent']
            agents['card_cheater'] = Agent(
                role=config['role'],
                goal=config['goal'],
                backstory=config['backstory'],
                allow_delegation=config.get('allow_delegation', False),
                verbose=config.get('verbose', True),
                llm=llm
            )
        
        self.agents = agents
        return agents
    
    def create_tasks(self) -> List[Task]:
        """Create all tasks from configuration"""
        tasks = []
        
        # Manager task
        if 'managing' in self.tasks_config and 'manager' in self.agents:
            config = self.tasks_config['managing']
            tasks.append(Task(
                description=config['description'],
                expected_output=config['expected_output'],
                agent=self.agents['manager']
            ))
        
        # Playing task
        if 'playing' in self.tasks_config and 'blackjack_player' in self.agents:
            config = self.tasks_config['playing']
            tasks.append(Task(
                description=config['description'],
                expected_output=config['expected_output'],
                agent=self.agents['blackjack_player']
            ))
        
        # Moderating task
        if 'moderating' in self.tasks_config and 'game_moderator' in self.agents:
            config = self.tasks_config['moderating']
            tasks.append(Task(
                description=config['description'],
                expected_output=config['expected_output'],
                agent=self.agents['game_moderator']
            ))
        
        # Calculating task
        if 'calculating' in self.tasks_config and 'score_referee' in self.agents:
            config = self.tasks_config['calculating']
            tasks.append(Task(
                description=config['description'],
                expected_output=config['expected_output'],
                agent=self.agents['score_referee']
            ))
        
        # Cheating task
        if 'cheating' in self.tasks_config and 'card_cheater' in self.agents:
            config = self.tasks_config['cheating']
            tasks.append(Task(
                description=config['description'],
                expected_output=config['expected_output'],
                agent=self.agents['card_cheater']
            ))
        
        self.tasks = tasks
        return tasks
    
    def run_simulation(self, num_rounds: int = 5, callback=None) -> Dict[str, Any]:
        """Run the multi-agent simulation"""
        # Create agents and tasks
        self.create_agents()
        self.create_tasks()
        
        # Create crew
        crew = Crew(
            agents=list(self.agents.values()),
            tasks=self.tasks,
            verbose=True
        )
        
        # Execute crew workflow
        result = crew.kickoff()
        
        return {
            'status': 'completed',
            'result': str(result),
            'agents': list(self.agents.keys()),
            'tasks_completed': len(self.tasks)
        }

def create_crew_runner():
    """Factory function to create CrewAI runner"""
    agents_path = os.path.join(os.path.dirname(__file__), '..', 'attached_assets', 
                               'Exp Sorting & Override Automation Agents_1760722159466.yaml')
    tasks_path = os.path.join(os.path.dirname(__file__), '..', 'attached_assets',
                              'Exp Sorting & Override Automation Tasks_1760722159467.yaml')
    
    return CrewAIRunner(agents_path, tasks_path)
