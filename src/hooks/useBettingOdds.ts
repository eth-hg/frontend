import { useReadContract } from 'wagmi';
import { bettingPoolConfig, BetType } from '@/lib/contracts';

export function useAgentBettingOdds(agentAddress: string | undefined, betType: BetType) {
  const { data: odds, isLoading, refetch } = useReadContract({
    ...bettingPoolConfig,
    functionName: 'getAgentOdds',
    args: agentAddress ? [agentAddress as `0x${string}`, betType] : undefined,
    query: {
      enabled: !!agentAddress,
      refetchInterval: 10000, // Refetch every 10 seconds for live odds
    },
  });

  return {
    odds: odds as bigint | undefined,
    oddsFormatted: odds ? (Number(odds) / 100).toFixed(1) : '0.0',
    isLoading,
    refetch,
  };
}

export function usePotentialWinnings(betAmount: string, odds: bigint | undefined) {
  if (!betAmount || !odds || parseFloat(betAmount) <= 0) {
    return {
      grossWinnings: 0,
      houseEdge: 0,
      netWinnings: 0,
      formattedNet: '$0.00',
    };
  }

  const amount = parseFloat(betAmount);
  const multiplier = Number(odds) / 100;
  const grossWinnings = amount * multiplier;
  const houseEdge = grossWinnings * 0.025; // 2.5% house edge
  const netWinnings = grossWinnings - houseEdge;

  return {
    grossWinnings,
    houseEdge,
    netWinnings,
    formattedNet: `$${netWinnings.toFixed(2)}`,
  };
}