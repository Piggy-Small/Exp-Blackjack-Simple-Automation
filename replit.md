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
    1.  **Manager Agent** (Gemini 2.0 Flash): Orchestrates the team, memorizes cheating patterns.
    2.  **Blackjack Player** (Gemini 2.0 Flash): Plays honestly, adapts to cheating.
    3.  **Game Moderator** (Gemini 2.0 Flash): Monitors gameplay, detects cheating.
    4.  **Score Referee** (OpenAI GPT-4o-mini): Tracks points, applies penalties, uses a Math Calculator tool for precise scoring.
    5.  **Card Cheater** (Groq Llama 3.3 70B): Attempts creative cheating strategies.
- **Real-time Communication**: WebSocket for broadcasting simulation events (`simulation_started`, `event`) to connected clients.
- **API Endpoints**: `/api/simulation/start`, `/api/simulation/:id`, `/api/simulation/:id/pause`, `/api/simulation/:id/reset`.
- **Core Logic**:
    -   **100% LLM-Powered Simulation**: All agents utilize genuine LLM reasoning for strategies and calculations.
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
    -   **Cheating Mechanics**: Probability-based cheating with a cooldown period after being caught.
    -   **Error Handling**: Robust error handling with structured `agent_error` events and graceful fallbacks for LLM failures.
    -   **Process Management**: Python subprocess for CrewAI, managed via SIGTERM for graceful pause/reset.

## External Dependencies
- **LLM Providers**:
    -   **Google Gemini 2.0 Flash**: Used by Manager, Blackjack Player, and Game Moderator agents.
        - **API Key Rotation**: The system supports multiple Gemini API keys to distribute load and avoid rate limits. Configure keys as:
            - `GEMINI_API_KEY` (primary key)
            - `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, `GEMINI_API_KEY_4` (additional backup keys)
        - On simulation start, the system emits a `system_info` event: `{"type": "system_info", "message": "Loaded X Gemini API key(s) for rotation", "metadata": {"key_count": X}}`
        - When a rate limit is hit, the system automatically rotates to the next available key and retries the round
        - If all keys are exhausted, fallback responses are used to keep the simulation running
        - **Free tier quotas**: 50 requests/day per key (5 keys = 250 requests/day total; ~62 rounds with 4 Gemini calls per round)
    -   **OpenAI GPT-4o-mini**: Used by the Score Referee for precise mathematical calculations (requires `OPENAI_API_KEY`).
    -   **Groq Llama 3.3 70B**: Used by the Card Cheater agent for fast, creative tactics.
- **Frontend Framework**: React
- **Frontend Language**: TypeScript
- **Backend Framework**: Express.js
- **Backend Language**: Python (for CrewAI)
- **Real-time Communication**: WebSockets
- **Configuration**: YAML files for agent and task definitions.