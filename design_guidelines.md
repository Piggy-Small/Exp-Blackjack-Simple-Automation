# Design Guidelines: CrewAI Blackjack Simulation Dashboard

## Design Approach

**System-Based Approach** with gaming aesthetics overlay. Using Material Design principles for data-dense components, enhanced with a sophisticated gaming/casino-inspired visual treatment to match the Blackjack simulation theme.

**Justification**: This is a utility-focused application requiring real-time data visualization, agent activity monitoring, and complex state tracking. Material Design provides robust patterns for cards, chips, data displays, and real-time updates while maintaining clarity.

## Core Design Elements

### A. Color Palette

**Dark Mode Primary** (Casino/Gaming Theme):
- Background: 220 15% 8% (deep charcoal with blue undertone)
- Surface: 220 12% 12% (card/panel background)
- Surface Elevated: 220 10% 16% (active cards, modals)
- Primary: 142 76% 45% (casino green for player wins/actions)
- Danger: 0 84% 60% (red for cheating detection, losses)
- Warning: 38 92% 50% (amber for suspicious activity)
- Info: 210 100% 60% (blue for game state, neutral info)
- Text Primary: 0 0% 98%
- Text Secondary: 220 8% 70%

**Light Mode** (if needed):
- Background: 220 20% 97%
- Surface: 0 0% 100%
- Primary: 142 70% 40%

### B. Typography

**Font Stack**:
- Primary: 'Inter' (Google Fonts) - clean, readable for data
- Monospace: 'JetBrains Mono' (Google Fonts) - for logs, scores, technical data
- Display: 'Outfit' (Google Fonts) - for agent names, game titles

**Type Scale**:
- Display: text-4xl font-bold (agent cards, game titles)
- Heading: text-2xl font-semibold (section headers)
- Body: text-base font-normal (descriptions, logs)
- Caption: text-sm font-medium (labels, metadata)
- Mono: text-sm font-mono (scores, technical data)

### C. Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8 for consistency
- Micro spacing: p-2, gap-2 (within components)
- Standard spacing: p-4, gap-4 (component padding, grid gaps)
- Section spacing: p-6, gap-6 (between sections)
- Major spacing: p-8, gap-8 (page margins, large separations)

**Grid System**:
- Main layout: 12-column grid (grid-cols-12)
- Game area: 8 columns (col-span-8) - central focus
- Sidebar panels: 4 columns (col-span-4) - scores, agent status
- Mobile: Stack to single column (grid-cols-1)

### D. Component Library

**Core UI Elements**:

*Agent Status Cards*:
- Rounded corners (rounded-lg)
- Subtle border with role-based color accent (border-l-4)
- Avatar/icon with agent type indicator
- Status badge (active/thinking/waiting)
- Last action timestamp

*Game Board Visualization*:
- Central card display area with 3D perspective transform
- Player vs Cheater split view (grid-cols-2 on desktop)
- Card hand visualization with slight overlap
- Current action indicator with pulse animation

*Score Dashboard*:
- Large numerical displays (text-5xl font-bold)
- Win/Loss indicators with +/- symbols
- Cheating incident counter with warning icon
- Round number tracker
- Trend sparkline charts

*Activity Log Panel*:
- Reverse chronological feed
- Color-coded message types (agent communication, game events, cheating detection)
- Expandable message details
- Filter by agent or event type
- Monospace timestamps

**Navigation**:
- Top navbar with simulation controls (Start, Pause, Reset)
- Round counter and game status
- Settings dropdown (speed control, auto-advance)

**Forms & Controls**:
- Simulation speed slider
- Number of rounds input
- Agent configuration toggles
- Dark glass morphism effect on control panels

**Data Displays**:
- Real-time score cards with animated number transitions
- Agent decision timeline (horizontal scrollable)
- Cheating detection alerts (toast notifications with stack)
- Round summary cards after each game

**Overlays**:
- Cheating detection modal (blur backdrop, centered)
- Agent thinking process tooltip (on hover)
- Game result modal with confetti effect (wins)

### E. Animation & Interactions

**Minimal, Purposeful Animations**:
- Card dealing: Smooth slide-in from deck (200ms ease-out)
- Score updates: Number count-up animation (300ms)
- Cheating alert: Subtle shake + glow effect (500ms)
- Agent status: Fade transition between states (150ms)
- Message addition: Slide-down in log (200ms ease-in-out)

**No Distracting Effects**: Avoid continuous animations, parallax, or ornamental motion

## Visual Hierarchy

**Information Priority**:
1. Current game state (central board, large)
2. Real-time scores (prominent sidebar)
3. Cheating detection alerts (immediate visibility)
4. Agent communications (scrollable log)
5. Controls (accessible but secondary)

**Layout Flow**:
- Z-pattern reading: Logo/status → Controls → Game board → Scores → Log
- Sticky score panel on scroll
- Fixed simulation controls bar
- Scrollable activity feed

## Responsive Strategy

**Desktop (lg: 1024px+)**:
- Three-panel layout: Sidebar left (agents) | Center (game) | Sidebar right (scores)
- Full feature visibility

**Tablet (md: 768px)**:
- Two-panel: Game + collapsible score panel
- Agent cards in horizontal scroll

**Mobile (base)**:
- Stacked single column
- Tabbed interface (Game | Scores | Agents | Log)
- Bottom navigation bar for quick switching

## Key Unique Elements

**Casino-Inspired Details**:
- Felt-texture subtle background on game board
- Poker chip style score indicators
- Card-flip animation for reveals
- Green baize color on game surface

**Agent Differentiation**:
- Manager: Blue theme, orchestration icon
- Player: Green theme, spade icon
- Moderator: Yellow theme, gavel icon
- Referee: Purple theme, whistle icon
- Cheater: Red theme, mask icon

**Cheating Detection Visual**:
- Red pulsing border on caught agent card
- Alert toast with skull icon
- Score penalty shown with animated -2 indicator
- Flash effect on detection moment

## Images

**Hero Section**: None - This is a dashboard/tool, not a marketing page. Launch directly into the simulation interface.

**In-Application Visuals**:
- Card deck sprite sheet for rendering playing cards
- Agent avatar icons (use Heroicons or custom illustrations)
- Background texture (subtle felt pattern) for game surface
- Trophy/medal icons for winning streaks

This design creates a sophisticated monitoring dashboard with gaming aesthetics that makes complex multi-agent interactions visually clear and engaging to observe.