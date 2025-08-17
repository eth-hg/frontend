import { useWatchContractEvent, useReadContract, usePublicClient } from 'wagmi';
import { useState, useEffect } from 'react';
import { gameManagerConfig, gameHookV4Config, bettingPoolConfig } from '@/lib/contracts';
import { formatEther, parseAbiItem } from 'viem';

export interface TradeEvent {
  id: string;
  time: string;
  agent: string;
  action: 'BUY' | 'SELL' | 'ELIMINATED';
  amount?: number;
  result?: number;
  blockNumber?: bigint;
  transactionHash?: string;
}

export interface BetEvent {
  id: string;
  bettor: string;
  targetAgent: string;
  amount: bigint;
  betType: number;
  time: string;
  blockNumber?: bigint;
  transactionHash?: string;
}

// Hook to listen for real-time swap events from GameHook
export function useSwapEvents() {
  const [events, setEvents] = useState<TradeEvent[]>([]);

  useWatchContractEvent({
    ...gameHookV4Config,
    eventName: 'SwapExecuted',
    onLogs(logs) {
      console.log('Swap events received:', logs);
      const newEvents = logs.map((log: any) => {
        const agent = log.args?.agent || '0x...';
        const fee = log.args?.fee || BigInt(0);
        
        return {
          id: `swap-${log.blockNumber}-${log.logIndex}`,
          time: new Date().toLocaleTimeString(),
          agent: typeof agent === 'string' ? 
            `${agent.slice(0, 6)}...${agent.slice(-4)}` : 
            '0x...unknown',
          action: 'BUY' as const,
          amount: fee ? Number(fee) / 1e18 : undefined, // Convert to token amount
          blockNumber: log.blockNumber,
          transactionHash: log.transactionHash,
        };
      });

      setEvents((prev) => [...newEvents, ...prev].slice(0, 50));
    },
  });

  return { events };
}

// Hook to listen for agent eliminations
export function useEliminationEvents() {
  const [eliminations, setEliminations] = useState<TradeEvent[]>([]);

  useWatchContractEvent({
    ...gameManagerConfig,
    eventName: 'AgentEliminated',
    onLogs(logs) {
      console.log('Elimination events received:', logs);
      const newEliminations = logs.map((log: any) => {
        const wallet = log.args?.wallet || '0x...';
        const round = log.args?.round;
        
        return {
          id: `elim-${log.blockNumber}-${log.logIndex}`,
          time: new Date().toLocaleTimeString(),
          agent: typeof wallet === 'string' ? 
            `${wallet.slice(0, 6)}...${wallet.slice(-4)}` : 
            '0x...unknown',
          action: 'ELIMINATED' as const,
          blockNumber: log.blockNumber,
          transactionHash: log.transactionHash,
        };
      });

      setEliminations((prev) => [...newEliminations, ...prev].slice(0, 20));
    },
  });

  return { eliminations };
}

// Hook to listen for betting events
export function useBettingEvents() {
  const [betEvents, setBetEvents] = useState<BetEvent[]>([]);

  useWatchContractEvent({
    ...bettingPoolConfig,
    eventName: 'BetPlaced',
    onLogs(logs) {
      const newBets = logs.map((log) => {
        const { betId, bettor, targetAgent, amount, betType } = log.args;
        return {
          id: `bet-${betId}`,
          bettor: bettor as string,
          targetAgent: targetAgent as string,
          amount: amount as bigint,
          betType: betType as number,
          time: new Date().toLocaleTimeString(),
          blockNumber: log.blockNumber,
          transactionHash: log.transactionHash,
        };
      });

      setBetEvents((prev) => [...newBets, ...prev].slice(0, 30));
    },
  });

  return { betEvents };
}

// Hook to listen for portfolio updates
export function usePortfolioEvents() {
  const [portfolioUpdates, setPortfolioUpdates] = useState<Array<{
    agent: string;
    newValue: bigint;
    time: string;
  }>>([]);

  useWatchContractEvent({
    ...gameManagerConfig,
    eventName: 'PortfolioUpdated',
    onLogs(logs) {
      const updates = logs.map((log) => {
        const { wallet, newValue } = log.args;
        return {
          agent: wallet as string,
          newValue: newValue as bigint,
          time: new Date().toLocaleTimeString(),
        };
      });

      setPortfolioUpdates((prev) => [...updates, ...prev].slice(0, 100));
    },
  });

  return { portfolioUpdates };
}

// Hook to listen for hazard events
export function useHazardEvents() {
  const [hazardEvents, setHazardEvents] = useState<Array<{
    agent: string;
    hazardType: bigint;
    penalty: bigint;
    time: string;
  }>>([]);

  useWatchContractEvent({
    ...gameManagerConfig,
    eventName: 'HazardApplied',
    onLogs(logs) {
      const hazards = logs.map((log) => {
        const { agent, hazardType, penalty } = log.args;
        return {
          agent: agent as string,
          hazardType: hazardType as bigint,
          penalty: penalty as bigint,
          time: new Date().toLocaleTimeString(),
        };
      });

      setHazardEvents((prev) => [...hazards, ...prev].slice(0, 50));
    },
  });

  return { hazardEvents };
}

// Combined hook for all trading activity
export function useTradingActivity() {
  const { events: swapEvents } = useSwapEvents();
  const { eliminations } = useEliminationEvents();
  const { portfolioUpdates } = usePortfolioEvents();
  const { hazardEvents } = useHazardEvents();
  const [historicalEvents, setHistoricalEvents] = useState<TradeEvent[]>([]);
  const publicClient = usePublicClient();

  // Fetch historical events on mount
  useEffect(() => {
    const fetchHistoricalEvents = async () => {
      if (!publicClient) return;
      
      try {
        // Get current block
        const currentBlock = await publicClient.getBlockNumber();
        const fromBlock = currentBlock > BigInt(1000) ? currentBlock - BigInt(1000) : BigInt(0);

        // Fetch recent portfolio update events
        const logs = await publicClient.getLogs({
          address: gameManagerConfig.address,
          event: parseAbiItem('event PortfolioUpdated(address indexed wallet, uint256 newValue)'),
          fromBlock: fromBlock,
          toBlock: currentBlock,
        });

        console.log('Historical portfolio events:', logs.length);

        const events = logs.map((log: any, idx: number) => ({
          id: `hist-${log.blockNumber}-${idx}`,
          time: new Date().toLocaleTimeString(),
          agent: `${(log.args?.wallet || '').slice(0, 6)}...${(log.args?.wallet || '').slice(-4)}`,
          action: 'BUY' as const,
          amount: log.args?.newValue ? Number(log.args.newValue) / 1e18 : 0,
        }));

        setHistoricalEvents(events.slice(0, 20)); // Keep last 20
      } catch (error) {
        console.log('Could not fetch historical events:', error);
      }
    };

    fetchHistoricalEvents();
  }, [publicClient]);

  // Combine and sort all events by time
  const allActivity = [
    ...swapEvents,
    ...eliminations,
    ...historicalEvents,
    // Convert portfolio updates to trade events format
    ...portfolioUpdates.map(update => ({
      id: `portfolio-${update.agent}-${update.time}`,
      time: update.time,
      agent: update.agent.slice(0, 6) + '...' + update.agent.slice(-4),
      action: 'BUY' as const,
      amount: parseFloat(formatEther(update.newValue)),
    })),
  ].sort((a, b) => {
    // Sort by block number if available, otherwise by time string
    if (a.blockNumber && b.blockNumber) {
      return Number(b.blockNumber) - Number(a.blockNumber);
    }
    return new Date(b.time).getTime() - new Date(a.time).getTime();
  });

  return {
    activity: allActivity.slice(0, 50), // Return most recent 50 events
    swapEvents,
    eliminations,
    portfolioUpdates,
    hazardEvents,
  };
}

// Hook to get round timing information
export function useRoundTiming() {
  const { data: gameState } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getGameState',
    query: {
      refetchInterval: 1000, // Update every second for timing
    },
  });

  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    if (gameState) {
      const { roundStartTime, roundDuration } = gameState as any;
      const roundEndTime = Number(roundStartTime) + Number(roundDuration);
      const currentTime = Math.floor(Date.now() / 1000);
      const remaining = Math.max(0, roundEndTime - currentTime);
      setTimeLeft(remaining);

      const timer = setInterval(() => {
        const now = Math.floor(Date.now() / 1000);
        const newRemaining = Math.max(0, roundEndTime - now);
        setTimeLeft(newRemaining);
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [gameState]);

  return {
    timeLeft,
    gameState,
  };
}

// Hook to get game info like round duration constants
export function useGameInfo() {
  const { data: initialRoundDuration } = useReadContract({
    ...gameManagerConfig,
    functionName: 'INITIAL_ROUND_DURATION',
  });

  const { data: roundDurationDecrease } = useReadContract({
    ...gameManagerConfig,
    functionName: 'ROUND_DURATION_DECREASE',
  });

  return {
    initialRoundDuration: initialRoundDuration as bigint | undefined,
    roundDurationDecrease: roundDurationDecrease as bigint | undefined,
    initialRoundDurationFormatted: initialRoundDuration ? Number(initialRoundDuration) / 60 : 0, // In minutes
    roundDurationDecreaseFormatted: roundDurationDecrease ? Number(roundDurationDecrease) / 60 : 0, // In minutes
  };
}