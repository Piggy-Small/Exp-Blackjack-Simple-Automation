# CrewAI Blackjack Simulation Dashboard

## Overview
A sophisticated web application that runs and visualizes a CrewAI multi-agent Blackjack simulation. The system features strategic gameplay between an honest player and a card cheater, with a manager orchestrating the team, a moderator detecting cheating, and a referee tracking scores.

## Project Status
- **Current Phase**: Phase 3 - Integration Complete
- **Last Updated**: October 17, 2025
- **Tech Stack**: React + TypeScript frontend, Python Flask + CrewAI backend, WebSocket real-time updates

## Architecture

### Frontend (React + TypeScript)
- **Dashboard**: Main simulation visualization with real-time updates
- **Components**:
  - `SimulationDashboard`: Main orchestrator component
  - `GameBoard`: Visual game arena with player vs cheater split view
  - `AgentPanel`: Agent status cards with live activity indicators
  - `ScorePanel`: Real-time score tracking with incident counters
  - `ActivityLog`: Event timeline with agent communications
  - `SimulationControls`: Configuration panel (rounds, speed, auto-advance)
  - `ThemeToggle`: Dark/light mode switcher

### Backend (Python Flask - To Be Implemented)
- **CrewAI Integration**: Load YAML configs for agents and tasks
- **API Endpoints**:
  - `POST /api/simulation/start` - Start new simulation
  - `GET /api/simulation/:id/status` - Get current status
  - `GET /api/simulation/:id/events` - Stream game events
  - `POST /api/simulation/:id/pause` - Pause simulation
  - `POST /api/simulation/:id/reset` - Reset simulation

### Agent Configuration
The simulation uses 5 specialized agents:

1. **Manager Agent** (Blue)
   - Role: Chief Project Orchestrator
   - Coordinates team, memorizes cheating patterns, updates teammates

2. **Blackjack Player** (Green)
   - Role: Honest Player
   - Plays fairly but counters when opponent cheats

3. **Game Moderator** (Amber)
   - Role: Detective
   - Monitors gameplay, detects cheating, alerts team

4. **Score Referee** (Purple)
   - Role: Score Keeper
   - Tracks points, applies penalties for caught cheating

5. **Card Cheater** (Red)
   - Role: Rule Violator
   - Attempts creative cheating strategies to win

### Data Flow
1. User configures simulation parameters (rounds, speed)
2. Frontend sends start request to Flask backend
3. Backend loads YAML configs and initializes CrewAI crew
4. CrewAI executes multi-agent workflow
5. Backend streams events back to frontend via WebSocket/SSE
6. Frontend updates UI in real-time with agent actions, scores, detections

## Design System

### Theme
- **Primary Color**: Casino Green (#45A84A) - honest plays, wins
- **Destructive Color**: Red (#E73C3C) - cheating, violations
- **Warning Color**: Amber (#F59E0B) - suspicious activity
- **Info Color**: Blue (#3B82F6) - game state, neutral info
- **Dark Mode**: Deep charcoal background with blue undertone
- **Typography**: Inter (UI), JetBrains Mono (data/logs), Outfit (headings)

### Visual Elements
- **Casino Aesthetic**: Felt-texture backgrounds, poker chip indicators
- **Agent Differentiation**: Color-coded cards with role-specific icons
- **Score Visualization**: Large numerical displays with trend indicators
- **Activity Timeline**: Reverse chronological feed with event types
- **Responsive Design**: Three-panel desktop, stacked mobile with tabs

## User Preferences
- Default theme: Dark mode
- Animation speed: Minimal, purposeful (200-500ms transitions)
- Data density: High - information-rich dashboard
- Visual priority: Game state → Scores → Agent status → Logs

## Recent Changes
- **Oct 17, 2025**: Full MVP implementation complete
  - **Frontend**: All React components with casino gaming theme
  - **Design system**: Configured with proper color tokens and responsive layout
  - **Backend**: Flask API with CrewAI integration
  - **WebSocket**: Real-time event streaming and updates
  - **Integration**: Frontend connected to backend with mutations and live updates
  - **Features**: Start/pause/reset controls, score tracking, activity log, agent monitoring

## Completed Features
- ✅ Multi-agent CrewAI simulation with 5 specialized agents
- ✅ Real-time WebSocket communication
- ✅ Beautiful casino-themed UI with dark mode
- ✅ Score tracking with cheating detection
- ✅ Live activity log with event timeline
- ✅ Responsive design (desktop, tablet, mobile)
- ✅ Simulation controls (rounds, speed, auto-advance)
- ✅ Agent status monitoring
- ✅ Toast notifications for user feedback

## File Structure
```
client/src/
├── components/
│   ├── SimulationDashboard.tsx    # Main orchestrator
│   ├── GameBoard.tsx              # Game visualization
│   ├── AgentPanel.tsx             # Agent status cards
│   ├── ScorePanel.tsx             # Score tracking
│   ├── ActivityLog.tsx            # Event timeline
│   ├── SimulationControls.tsx    # Config controls
│   └── ThemeToggle.tsx            # Theme switcher
├── lib/
│   └── agent-config.ts            # Agent metadata
├── pages/
│   └── Dashboard.tsx              # Main page
└── App.tsx                        # Root component

server/
├── routes.ts                      # API routes (to implement)
├── storage.ts                     # Data persistence
└── [TBD] crew-runner.py          # CrewAI integration

shared/
└── schema.ts                      # TypeScript types & Zod schemas
```

## Configuration Files
- `attached_assets/Exp Sorting & Override Automation Agents_1760722159466.yaml` - Agent definitions
- `attached_assets/Exp Sorting & Override Automation Tasks_1760722159467.yaml` - Task definitions

## Testing Strategy
- Phase 3: End-to-end Playwright tests for:
  - Simulation start/pause/reset controls
  - Agent status updates and transitions
  - Score tracking and penalty calculations
  - Cheating detection and alerts
  - Event log updates and filtering
  - Theme toggle and responsive behavior
