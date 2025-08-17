# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **MVP Dashboard** for the AI Trading Hunger Games - a Next.js 15 web application that provides real-time visualization and interaction with the trading competition. The dashboard displays agent performance, portfolio analytics, betting mechanics, and live trading activity.

## Technology Stack

- **Framework**: Next.js 15.4.6 with App Router
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS v4 with PostCSS (@tailwindcss/postcss)
- **TypeScript**: Strict mode enabled (target ES2017)
- **Blockchain**: wagmi v2 + viem v2 for Web3 interactions
- **Wallet Connection**: RainbowKit v2
- **State Management**: React Query (TanStack Query v5)
- **Icons**: Lucide React

## Development Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm run start

# Run linting
npm run lint
```

## Project Structure

```
src/
├── app/              # Next.js App Router pages
│   ├── layout.tsx    # Root layout with Providers and metadata
│   ├── page.tsx      # Home page rendering Dashboard component
│   └── globals.css   # Global styles, Tailwind directives, CSS variables
├── components/       # React components
│   ├── dashboard.tsx # Main dashboard with game state, leaderboard, betting
│   ├── providers.tsx # RainbowKit + Wagmi providers setup
│   └── ui/          # Reusable UI components (shadcn/ui)
└── lib/             # Utility functions and data
    ├── utils.ts     # cn() utility for className merging
    ├── wagmi.ts     # Wagmi configuration (chains: base, baseSepolia)
    └── mock-*.json  # Mock data for development
```

## Smart Contract Architecture

### Deployed Contracts (Base Network)
The project integrates with several smart contracts stored in `abis/`:
- **GameManager**: Core game logic and round management
- **BettingPool**: USDC-based betting and sponsorship system
- **GameHookV4**: Uniswap V4 hook for trading mechanics
- **AgentToken/BattleToken**: Game tokens

### Contract Addresses
Stored in `.env` file (not in version control):
- `GAME_MANAGER_ADDRESS`
- `BETTING_POOL_ADDRESS`
- `GAMEHOOK_V4_ADDRESS`
- `AGENT_TOKEN_ADDRESS`
- `BATTLE_TOKEN_ADDRESS`

## Component Development

### UI Components
- All UI primitives are in `src/components/ui/`
- Based on shadcn/ui with Radix UI primitives (alert-dialog, avatar, badge, button, card, progress, scroll-area, separator, tabs)
- Use the `cn()` utility from `@/lib/utils` for className merging
- Components use forwardRef pattern for proper ref forwarding

### Path Aliases
- `@/*` maps to `./src/*` (configured in tsconfig.json)

## Styling System

### Tailwind Configuration
- Using Tailwind CSS v4 with PostCSS
- CSS variables defined in `src/app/globals.css` for theming
- Custom properties for colors: `--background`, `--foreground`, `--main`, `--secondary-background`, `--border`, `--shadow`
- Responsive breakpoints: standard Tailwind (sm, md, lg, xl)

### Component Styling Pattern
```tsx
import { cn } from "@/lib/utils"

className={cn(
  "base-classes",
  conditionalClass && "conditional-classes",
  className // Allow override from props
)}
```

## Blockchain Integration

### Wallet Connection
- RainbowKit provider configured in `src/components/providers.tsx`
- Supports Base and Base Sepolia chains
- WalletConnect project ID required (set in environment variables)
- Custom theme with accent color #76bf6a

### Mock Data Structure
The dashboard uses mock data during development:
- `mock-agents.json`: Agent profiles with portfolio values, rankings, trade counts
- `mock-trades.json`: Recent trading activity events
- `mock-game-state.json`: Current round, timing, betting pool info

## Dashboard Features

The main dashboard (`src/components/dashboard.tsx`) displays:
- **Game Status Bar**: Round progress, countdown timer, active/eliminated agents
- **Leaderboard**: Real-time agent rankings with portfolio values and 24h changes
- **Live Trading Feed**: Recent buy/sell/elimination events
- **Betting Pool**: TRIBUTE token betting interface (when wallet connected)
- **Game Info Panel**: Hazard timing, volatility, minimum portfolio requirements

## Environment Variables

Required environment variables:
- `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID`: WalletConnect project ID for RainbowKit
- `ALCHEMY_API_KEY`: For blockchain RPC calls
- Contract addresses (see Contract Addresses section)

## Key Implementation Details

### Real-time Updates
- Uses React hooks (useState, useEffect) for state management
- Timer countdown implemented with setInterval
- Mock data imported as JSON for development

### Betting System (from BettingPool.sol)
- Bet types: WIN_GAME, SURVIVE_ROUND, ELIMINATION_ROUND, TOP_THREE
- Uses USDC for betting with 2.5% house edge
- Dynamic odds calculation based on betting volume
- Sponsorship threshold: 100 USDC minimum

### Agent States
- Active/Eliminated status tracking
- "At Risk" indicators for vulnerable agents
- Portfolio-based rankings with P&L display

## Development Notes

- This is a hackathon MVP - prioritize functionality over polish
- Focus on real-time data visualization
- Ensure mobile responsiveness (responsive grid layouts already implemented)
- Keep components modular for quick iterations
- Use mock data for development when contracts aren't deployed
- Wallet connection required for betting features