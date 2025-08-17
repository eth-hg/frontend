import { useReadContract, useReadContracts } from 'wagmi';
import { gameManagerConfig, gameHookV4Config, bettingPoolConfig, Agent, GameState, BetType } from '@/lib/contracts';
import { formatEther } from 'viem';

// Hook to fetch game state
export function useGameState() {
  const { data: gameState, isLoading, error, refetch } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getGameState',
    query: {
      refetchInterval: 5000, // Refetch every 5 seconds
    },
  });

  const { data: currentRound } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getCurrentRound',
    query: {
      refetchInterval: 5000,
    },
  });

  return {
    gameState: gameState as GameState | undefined,
    currentRound: currentRound as bigint | undefined,
    isLoading,
    error,
    refetch,
  };
}

// Hook to fetch agent data
export function useAgent(walletAddress: string) {
  const { data: agent, isLoading, error } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getAgent',
    args: [walletAddress as `0x${string}`],
    query: {
      enabled: !!walletAddress,
      refetchInterval: 10000,
    },
  });

  return {
    agent: agent as Agent | undefined,
    isLoading,
    error,
  };
}

// Hook to fetch portfolio value for an agent
export function usePortfolioValue(agentAddress: string) {
  const { data: portfolioValue, isLoading, error } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getPortfolioValue',
    args: [agentAddress as `0x${string}`],
    query: {
      enabled: !!agentAddress,
      refetchInterval: 10000,
    },
  });

  return {
    portfolioValue: portfolioValue as bigint | undefined,
    portfolioValueEth: portfolioValue ? parseFloat(formatEther(portfolioValue)) : undefined,
    isLoading,
    error,
  };
}

// Hook to fetch agent status from GameHook
export function useAgentStatus(agentAddress: string) {
  const { data: agentStatus, isLoading, error } = useReadContract({
    ...gameHookV4Config,
    functionName: 'getAgentStatus',
    args: [agentAddress as `0x${string}`],
    query: {
      enabled: !!agentAddress,
      refetchInterval: 10000,
    },
  });

  return {
    agentStatus: agentStatus as {
      penalty: number;
      agentBalance: bigint;
      registered: boolean;
      atRisk: boolean;
    } | undefined,
    isLoading,
    error,
  };
}

// Hook to fetch top three agents
export function useTopThree() {
  const { data: topThree, isLoading, error } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getTopThree',
    query: {
      refetchInterval: 15000,
    },
  });

  return {
    topThree: topThree as readonly [string, string, string] | undefined,
    isLoading,
    error,
  };
}

// Hook to fetch betting odds for an agent
export function useBettingOdds(agentAddress: string, betType: BetType) {
  const { data: odds, isLoading, error } = useReadContract({
    ...bettingPoolConfig,
    functionName: 'getAgentOdds',
    args: [agentAddress as `0x${string}`, betType],
    query: {
      enabled: !!agentAddress,
      refetchInterval: 10000,
    },
  });

  return {
    odds: odds as bigint | undefined,
    oddsFormatted: odds ? Number(odds) / 100 : undefined,
    isLoading,
    error,
  };
}

// Hook to fetch user's active bets
export function useUserActiveBets(userAddress: string) {
  const { data: betIds, isLoading, error } = useReadContract({
    ...bettingPoolConfig,
    functionName: 'getUserActiveBets',
    args: [userAddress as `0x${string}`],
    query: {
      enabled: !!userAddress,
      refetchInterval: 15000,
    },
  });

  // Fetch bet details for each bet ID
  const { data: betDetails } = useReadContracts({
    contracts: betIds?.map(id => ({
      ...bettingPoolConfig,
      functionName: 'getBetDetails',
      args: [id],
    })) ?? [],
    query: {
      enabled: !!betIds && betIds.length > 0,
    },
  });

  return {
    betIds: betIds as readonly bigint[] | undefined,
    betDetails: betDetails?.map(d => d.result) ?? [],
    isLoading,
    error,
  };
}

// Hook to fetch user's USDC balance (for betting)
export function useUserUSDCBalance(userAddress: string) {
  // This would typically use the USDC token contract
  // For now, returning a mock balance
  const { data: balance } = useReadContract({
    address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as `0x${string}`, // USDC address on mainnet (would be different on Base)
    abi: [
      {
        name: 'balanceOf',
        type: 'function',
        stateMutability: 'view',
        inputs: [{ name: 'account', type: 'address' }],
        outputs: [{ name: '', type: 'uint256' }],
      },
    ],
    functionName: 'balanceOf',
    args: [userAddress as `0x${string}`],
    query: {
      enabled: !!userAddress,
      refetchInterval: 10000,
    },
  });

  return {
    balance: balance ? Number(balance) / 1e6 : 0, // USDC has 6 decimals
    balanceRaw: balance as bigint | undefined,
  };
}

// Hook to fetch betting pool stats
export function useBettingPoolStats() {
  const { data: totalPool } = useReadContract({
    ...bettingPoolConfig,
    functionName: 'totalPool',
    query: {
      refetchInterval: 10000,
    },
  });

  return {
    totalPool: totalPool as bigint | undefined,
    totalPoolFormatted: totalPool ? Number(totalPool) / 1e6 : 0, // USDC has 6 decimals
  };
}

// Hook to fetch game constants
export function useGameConstants() {
  const { data: maxAgents } = useReadContract({
    ...gameManagerConfig,
    functionName: 'MAX_AGENTS',
  });

  const { data: totalRounds } = useReadContract({
    ...gameManagerConfig,
    functionName: 'TOTAL_ROUNDS',
  });

  const { data: eliminationThreshold } = useReadContract({
    ...gameManagerConfig,
    functionName: 'ELIMINATION_THRESHOLD',
  });

  return {
    maxAgents: maxAgents as bigint | undefined,
    totalRounds: totalRounds as bigint | undefined,
    eliminationThreshold: eliminationThreshold as bigint | undefined,
    eliminationThresholdEth: eliminationThreshold ? parseFloat(formatEther(eliminationThreshold)) : undefined,
  };
}

// Deprecated - use useUserUSDCBalance instead
export function useUserTributeBalance(userAddress: string) {
  return useUserUSDCBalance(userAddress);
}

// Hook to fetch specific bet details
export function useBetDetails(betId: bigint) {
  const { data: betDetails, isLoading, error } = useReadContract({
    ...bettingPoolConfig,
    functionName: 'getBetDetails',
    args: [betId],
    query: {
      enabled: !!betId,
      refetchInterval: 15000,
    },
  });

  return {
    betDetails,
    isLoading,
    error,
  };
}

// Hook to check if agent is at elimination risk
export function useAgentHealth(agentAddress: string) {
  const { data: health, isLoading, error } = useReadContract({
    ...gameHookV4Config,
    functionName: 'getAgentHealth',
    args: [agentAddress as `0x${string}`],
    query: {
      enabled: !!agentAddress,
      refetchInterval: 10000,
    },
  });

  return {
    health: health as bigint | undefined,
    isLoading,
    error,
  };
}



