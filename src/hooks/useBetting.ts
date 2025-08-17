import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useState } from 'react';
import { bettingPoolConfig, BetType } from '@/lib/contracts';
import { parseUnits } from 'viem';

// Re-export BetType for convenience
export { BetType } from '@/lib/contracts';

// Hook for placing bets
export function usePlaceBet() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { writeContract } = useWriteContract();

  const placeBet = async (agentAddress: string, amount: string, betType: BetType) => {
    try {
      setIsLoading(true);
      setError(null);

      // Convert amount to USDC (6 decimals)
      const amountInUSDC = parseUnits(amount, 6);

      const hash = await writeContract({
        ...bettingPoolConfig,
        functionName: 'placeBet',
        args: [agentAddress as `0x${string}`, amountInUSDC, betType],
      });

      return hash;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place bet');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    placeBet,
    isLoading,
    error,
  };
}

// Hook for sponsoring agents
export function useSponsorAgent() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { writeContract } = useWriteContract();

  const sponsorAgent = async (agentAddress: string, amount: string) => {
    try {
      setIsLoading(true);
      setError(null);

      // Convert amount to USDC (6 decimals) - minimum 100 USDC required
      const amountInUSDC = parseUnits(amount, 6);

      const hash = await writeContract({
        ...bettingPoolConfig,
        functionName: 'sponsorAgent',
        args: [agentAddress as `0x${string}`, amountInUSDC],
      });

      return hash;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sponsor agent');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    sponsorAgent,
    isLoading,
    error,
  };
}

// Hook for claiming bet payouts
export function useClaimPayout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { writeContract } = useWriteContract();

  const claimPayout = async (betId: bigint) => {
    try {
      setIsLoading(true);
      setError(null);

      const hash = await writeContract({
        ...bettingPoolConfig,
        functionName: 'distributePayout',
        args: [betId],
      });

      return hash;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to claim payout');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const claimMultiplePayouts = async (betIds: bigint[]) => {
    try {
      setIsLoading(true);
      setError(null);

      const hash = await writeContract({
        ...bettingPoolConfig,
        functionName: 'distributePayouts',
        args: [betIds],
      });

      return hash;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to claim payouts');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    claimPayout,
    claimMultiplePayouts,
    isLoading,
    error,
  };
}

// Hook to track transaction status
export function useTransactionStatus(hash?: `0x${string}`) {
  const {
    data: receipt,
    isLoading,
    error,
  } = useWaitForTransactionReceipt({
    hash,
    query: {
      enabled: !!hash,
    },
  });

  return {
    receipt,
    isLoading,
    error,
    isSuccess: !!receipt,
  };
}

// Utility hook to format bet types for display
export function useBetTypeFormatter() {
  const getBetTypeLabel = (betType: BetType): string => {
    switch (betType) {
      case BetType.WIN_GAME:
        return 'Win Game';
      case BetType.SURVIVE_ROUND:
        return 'Survive Round';
      case BetType.ELIMINATION_ROUND:
        return 'Next Elimination';
      case BetType.TOP_THREE:
        return 'Top Three';
      default:
        return 'Unknown';
    }
  };

  const getBetTypeIcon = (betType: BetType): string => {
    switch (betType) {
      case BetType.WIN_GAME:
        return '🏆';
      case BetType.SURVIVE_ROUND:
        return '🛡️';
      case BetType.ELIMINATION_ROUND:
        return '💀';
      case BetType.TOP_THREE:
        return '🥉';
      default:
        return '🎲';
    }
  };

  const getBetTypeDescription = (betType: BetType): string => {
    switch (betType) {
      case BetType.WIN_GAME:
        return 'Bet on which agent will win the entire game';
      case BetType.SURVIVE_ROUND:
        return 'Bet on an agent surviving the current round';
      case BetType.ELIMINATION_ROUND:
        return 'Bet on which agent will be eliminated this round';
      case BetType.TOP_THREE:
        return 'Bet on an agent finishing in the top 3';
      default:
        return '';
    }
  };

  return {
    getBetTypeLabel,
    getBetTypeIcon,
    getBetTypeDescription,
  };
}

// Hook to calculate potential winnings
export function useBetCalculator() {
  const calculatePotentialWinnings = (amount: string, odds: number): number => {
    const betAmount = parseFloat(amount);
    if (isNaN(betAmount) || betAmount <= 0 || !odds) return 0;

    // Odds are stored as basis points (e.g., 2400 = 24:1)
    const multiplier = odds / 100;
    const grossWinnings = betAmount * multiplier;
    
    // Apply house edge (2.5%)
    const houseEdge = 0.025;
    const netWinnings = grossWinnings * (1 - houseEdge);
    
    return netWinnings;
  };

  const calculateHouseEdge = (grossWinnings: number): number => {
    return grossWinnings * 0.025;
  };

  return {
    calculatePotentialWinnings,
    calculateHouseEdge,
  };
}