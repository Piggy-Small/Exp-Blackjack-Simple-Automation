# CrewAI Blackjack Simulation Dashboard

## Overview
A sophisticated web application that runs and visualizes a CrewAI multi-agent Blackjack simulation. The system features strategic gameplay between an honest player and a card cheater, with a manager orchestrating the team, a moderator detecting cheating, and a referee tracking scores. The project aims to demonstrate advanced multi-agent AI capabilities, showcasing genuine LLM reasoning for both strategic decisions and complex calculations in a dynamic, real-time environment.

## User Preferences
- Default theme: Dark mode
- Animation speed: Minimal, purposeful (200-500ms transitions)
- Data density: High - information-rich dashboard
- Visual priority: Game state → Scores → Agent status → Logs

## System Architecture
The application consists of a React + TypeScript frontend, an Express.js + TypeScript backend, and a Python CrewAI simulation engine.

### UI/UX Decisions
- **Theme**: Casino Green primary color, Red for cheating, Amber for warnings, Blue for info. Dark mode is default.
- **Typography**: Inter (UI), JetBrains Mono (data/logs), Outfit (headings).
- **Visual Elements**: Casino aesthetic with felt-texture backgrounds, poker chip indicators, color-coded agent cards, large numerical score displays, and a reverse chronological activity timeline.
- **Responsiveness**: Three-panel desktop layout, stacked mobile with tabs.
- **Animations**: 
    - **Card Dealing**: Spring physics animations with 0.3s stagger, cards fly in from offscreen with rotation and scale effects, hover effects on cards
    - **Turn Indicators**: Glowing ring-2 borders around active player (green for honest player, red for cheater) with shadow effects
    - **Phase Display**: Top bar shows current game phase (Dealing, Player Thinking, Cheater Plotting, Moderator Checking, Calculating Scores) with pulsing indicator dot
    - **Agent Thinking**: "Thinking..." / "Plotting..." labels appear with pulsing opacity while agents process
    - **Score Updates**: Scores scale to 1.3x and flash green (+) or red (-) when updated, with floating +/- indicators
    - **Particle Effects**: Tactic update particles for strategy changes
    - **Phase Management**: Event-driven state updates with timeout cleanup to prevent drift
- **Layout**: Main game arena expanded to 75% width with a large, central circular Play/Pause/Reset button.

### Technical Implementations
- **Frontend (React + TypeScript)**: Main dashboard with components for game board, agent panels, score tracking, activity log, simulation controls, and theme toggling.
- **Backend (Express.js + TypeScript)**: Serves as the API gateway and WebSocket server, managing simulation states and streaming events.
- **Simulation Engine (Python CrewAI)**: Runs the multi-agent Blackjack simulation. It uses 5 specialized agents:
    1.  **Manager Agent** (Gemini 2.5 Flash): Orchestrates the team, memorizes cheating patterns.
    2.  **Blackjack Player** (Gemini 2.5 Flash): Plays honestly, adapts to cheating.
    3.  **Game Moderator** (Gemini 2.5 Flash): Monitors gameplay, detects cheating.
    4.  **Score Referee** (Gemini 2.5 Flash): Tracks points, applies penalties, uses a Math Calculator tool for precise scoring.
    5.  **Card Cheater** (Groq Llama 3.3 70B): Attempts creative cheating strategies.
- **Real-time Communication**: WebSocket for broadcasting simulation events (`simulation_started`, `event`) to connected clients.
- **API Endpoints**: 
    - `/api/simulation/start`: Creates and starts a new simulation
    - `/api/simulation/:id`: Retrieves a specific simulation
    - `/api/simulation/:id/pause`: Pauses a running simulation
    - `/api/simulation/:id/reset`: Resets a simulation
    - `/api/simulations`: Retrieves the 5 most recent simulations for history
- **History Management**: 
    - The system maintains a rolling history of the 5 most recent completed games
    - When starting a new game, the oldest non-running simulation is automatically deleted
    - If all 5 slots are occupied by running simulations, new simulation requests return a 409 error
    - The History tab displays real game results (scores, rounds, cheating incidents) from the database
- **Core Logic**:
    -   **100% LLM-Powered Simulation**: All agents utilize genuine LLM reasoning for strategies and calculations.
    -   **YAML Task Definitions Used**: All agent tasks pull from `blackjack_tasks.yaml` with strategic guidelines (e.g., "If you have a strong hand (19-21), consider playing honestly")
    -   **LLM-Driven Cheating Decisions**: The cheater's LLM output is parsed to determine if it actually decided to cheat, making the LLM's reasoning authoritative (not random probability)
    -   **CrewAI Flow-Based Orchestration**: Multi-agent collaboration using Flow architecture with @start/@listen decorators for the HONEST TEAM:
        - **Manager Coordinates** (@start): Analyzes round, provides strategic context
        - **Moderator Detects** (@listen manager): Receives Manager's analysis, detects cheating
        - **Player Strategizes** (@listen moderator): Develops tactics informed by Manager + Moderator
        - **Referee Calculates** (@listen moderator): Uses full context (Manager + Moderator) for scoring
        - **Cheater Operates Independently**: Not part of the Flow - makes adversarial decisions outside team collaboration
    -   **Context Passing Between Honest Team**: Manager's analysis → Moderator → Player/Referee (team agents build on each other's reasoning)
    -   **Shared State Management**: RoundState (Pydantic model) persists manager_analysis and moderator_findings for downstream agents
    -   **LLM-Based Score Calculations**: Referee uses a `math_calculator` tool and LLM reasoning to compute scores, receiving full game state each round.
    -   **Genuine LLM-Generated Strategies**: Agent strategies displayed in the UI are actual LLM outputs from Gemini & Groq.
    -   **100% LLM-Driven Decisions**: The cheater's behavior is determined by actual LLM reasoning using structured YAML output (`CHEATING_DECISION: YES/NO`), not random probability or system overrides. The LLM follows YAML strategic guidelines ("If caught last round, play honestly" and "If strong hand 19-21, consider playing honestly") but makes the final authoritative decision, allowing for realistic human-like behavior including irrational choices.
    -   **UI Strategy Display**: Full strategy text is visible with:
        - Smaller font (`text-xs`) to fit more content
        - Scrollable containers (`max-h-[120px] overflow-y-auto`) for long text
        - Word wrapping (`break-words`) to prevent overflow
    -   **Error Handling**: Robust error handling with structured `agent_error` events and graceful fallbacks for LLM failures.
    -   **Process Management**: Python subprocess for CrewAI, managed via SIGTERM for graceful pause/reset.
    -   **Pause/Resume Logic**: When resuming, simulation starts from the NEXT round (currentRound + 1) to prevent card/score mismatch. Frontend tracks dealt rounds via `lastDealtRoundRef` to avoid re-dealing same round, so resuming from current round would cause Python to deal new cards while frontend shows old cards.

## External Dependencies
- **LLM Providers**:
    -   **Google Gemini 2.5 Flash**: Used by all honest team agents (Manager, Blackjack Player, Game Moderator, and Score Referee).
        - **API Key Rotation System**:
            - **Proactive Distribution**: Each of the 4 honest team agents is assigned a different Gemini API key at startup, spreading load across all available keys from the start
            - **Reactive Rotation**: When any agent hits a rate limit, the system automatically recreates all agents with freshly rotated keys and retries the failed round
            - **Configuration**: Configure keys as environment variables:
                - `GEMINI_API_KEY` (primary key)
                - `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, `GEMINI_API_KEY_4` (additional keys)
            - **System Events**:
                - On startup: `{"type": "system_info", "message": "Loaded X Gemini API key(s) for rotation", "metadata": {"key_count": X}}`
                - On rotation: `{"type": "system_info", "message": "Rotated API keys and recreated agents (using X keys)", "metadata": {"key_count": X}}`
            - **Fallback Behavior**: If all keys are exhausted, the system uses rule-based fallback responses to keep the simulation running
        - **Free tier quotas**: 10 requests/minute per key; with 5 keys, the system can sustain ~50 requests/minute across all agents
    -   **Groq Llama 3.3 70B**: Used by the Card Cheater agent for fast, creative tactics (requires `GROQ_API_KEY`).
- **Frontend Framework**: React
- **Frontend Language**: TypeScript
- **Backend Framework**: Express.js
- **Backend Language**: Python (for CrewAI)
- **Real-time Communication**: WebSockets
- **Configuration**: YAML files for agent and task definitions.