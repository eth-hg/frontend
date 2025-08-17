import { sepolia } from 'wagmi/chains';
import GameManagerAbi from '@/abis/GameManager.json';
import GameHookV4Abi from '@/abis/GameHookV4.json';
import BettingPoolAbi from '@/abis/BettingPool.json';

// Contract addresses from environment variables
export const CONTRACTS = {
  GAME_MANAGER: process.env.NEXT_PUBLIC_GAME_MANAGER_ADDRESS || process.env.GAME_MANAGER_ADDRESS,
  BETTING_POOL: process.env.NEXT_PUBLIC_BETTING_POOL_ADDRESS || process.env.BETTING_POOL_ADDRESS,
  GAMEHOOK_V4: process.env.NEXT_PUBLIC_GAMEHOOK_V4_ADDRESS || process.env.GAMEHOOK_V4_ADDRESS,
  AGENT_TOKEN: process.env.NEXT_PUBLIC_AGENT_TOKEN_ADDRESS || process.env.AGENT_TOKEN_ADDRESS,
  BATTLE_TOKEN: process.env.NEXT_PUBLIC_BATTLE_TOKEN_ADDRESS || process.env.BATTLE_TOKEN_ADDRESS,
} as const;

// Contract configurations for wagmi
export const gameManagerConfig = {
  address: CONTRACTS.GAME_MANAGER as `0x${string}`,
  abi: GameManagerAbi,
  chainId: sepolia.id,
} as const;

export const gameHookV4Config = {
  address: CONTRACTS.GAMEHOOK_V4 as `0x${string}`,
  abi: GameHookV4Abi,
  chainId: sepolia.id,
} as const;

export const bettingPoolConfig = {
  address: CONTRACTS.BETTING_POOL as `0x${string}`,
  abi: BettingPoolAbi,
  chainId: sepolia.id,
} as const;

// Bet types enum matching the contract
export enum BetType {
  WIN_GAME = 0,
  SURVIVE_ROUND = 1,
  ELIMINATION_ROUND = 2,
  TOP_THREE = 3,
}

// Game phase enum matching the contract
export enum GamePhase {
  REGISTRATION = 0,
  ACTIVE = 1,
  COMPLETED = 2,
}

// Type definitions based on contract structs
export interface Agent {
  owner: string;
  isActive: boolean;
  wallet: string;
  portfolioValue: bigint;
  registrationTime: bigint;
  name: string;
}

export interface GameState {
  phase: GamePhase;
  currentRound: bigint;
  roundStartTime: bigint;
  roundDuration: bigint;
  totalAgents: bigint;
  activeAgents: bigint;
}

export interface BetDetails {
  bettor: string;
  targetAgent: string;
  amount: bigint;
  betType: BetType;
  odds: bigint;
  round: bigint;
  settled: boolean;
  won: boolean;
  paidOut: boolean;
}