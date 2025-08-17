import { useState, useEffect } from 'react';
import { usePublicClient, useReadContract } from 'wagmi';
import { gameManagerConfig, gameHookV4Config, Agent } from '@/lib/contracts';
import { formatEther, parseAbiItem } from 'viem';

export interface DashboardAgent {
  id: string;
  name: string;
  address: string;
  portfolio: number;
  change24h: number;
  trades: number;
  isActive: boolean;
  atRisk: boolean;
  rank: number;
  lastUpdate?: string;
}

export function useAllAgents() {
  const [agents, setAgents] = useState<DashboardAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const publicClient = usePublicClient();

  // Get game state to know active agents count
  const { data: gameState } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getGameState',
    query: {
      refetchInterval: 10000,
    },
  });

  // Get elimination threshold
  const { data: eliminationThreshold } = useReadContract({
    ...gameManagerConfig,
    functionName: 'ELIMINATION_THRESHOLD',
  });

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Check if we have a public client
        if (!publicClient) {
          console.log('No public client available, waiting for connection...');
          setIsLoading(false);
          return;
        }

        console.log('Fetching agents from contract:', gameManagerConfig.address);
        
        // With Alchemy, we can fetch all events from contract deployment
        const registrationLogs = await publicClient.getLogs({
          address: gameManagerConfig.address,
          event: parseAbiItem('event AgentRegistered(address indexed wallet, string name)'),
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        console.log('Found registration logs:', registrationLogs.length);

        // Fetch all AgentEliminated events
        const eliminationLogs = await publicClient.getLogs({
          address: gameManagerConfig.address,
          event: parseAbiItem('event AgentEliminated(address indexed wallet, uint256 round)'),
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        // Fetch all PortfolioUpdated events for the latest portfolio values
        const portfolioLogs = await publicClient.getLogs({
          address: gameManagerConfig.address,
          event: parseAbiItem('event PortfolioUpdated(address indexed wallet, uint256 newValue)'),
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        // Build a map of agents
        const agentMap = new Map<string, {
          name: string;
          address: string;
          isEliminated: boolean;
          portfolioValue: bigint;
          tradeCount: number;
          portfolioHistory: { value: bigint; timestamp: bigint }[];
        }>();

        // Process registration events
        registrationLogs.forEach((log) => {
          console.log('Processing registration log:', log);
          
          // Try to extract wallet address from args or decode from topics
          let wallet = (log as any).args?.wallet;
          if (!wallet && (log as any).topics?.[1]) {
            // Decode address from topic (remove 0x prefix and pad)
            wallet = '0x' + (log as any).topics[1].slice(-40);
          }
          
          const name = (log as any).args?.name || 'Unknown Agent';
          
          if (!wallet) {
            console.error('Could not extract wallet address from log:', log);
            return;
          }
          
          console.log('Adding agent:', wallet, name);
          
          agentMap.set(wallet.toLowerCase(), {
            name,
            address: wallet,
            isEliminated: false,
            portfolioValue: BigInt(10000) * BigInt(10 ** 18), // Initial portfolio value (10000 BATTLE tokens)
            tradeCount: 0,
            portfolioHistory: [],
          });
        });

        // Process elimination events
        eliminationLogs.forEach((log) => {
          let wallet = (log as any).args?.wallet;
          if (!wallet && (log as any).topics?.[1]) {
            wallet = '0x' + (log as any).topics[1].slice(-40);
          }
          if (wallet) {
            const agent = agentMap.get(wallet.toLowerCase());
            if (agent) {
              agent.isEliminated = true;
              console.log('Agent eliminated:', wallet);
            }
          }
        });

        // Process portfolio updates (keep only latest for each agent)
        const latestPortfolios = new Map<string, { value: bigint; blockNumber: bigint }>();
        portfolioLogs.forEach((log) => {
          let wallet = (log as any).args?.wallet;
          if (!wallet && (log as any).topics?.[1]) {
            wallet = '0x' + (log as any).topics[1].slice(-40);
          }
          
          const newValue = (log as any).args?.newValue || BigInt(0);
          const blockNumber = (log as any).blockNumber || BigInt(0);
          
          if (wallet) {
            const walletLower = wallet.toLowerCase();
            const existing = latestPortfolios.get(walletLower);
            if (!existing || blockNumber > existing.blockNumber) {
              latestPortfolios.set(walletLower, { value: newValue, blockNumber });
            }

            // Track trade count (each portfolio update is from a trade)
            const agent = agentMap.get(walletLower);
            if (agent) {
              agent.tradeCount++;
              agent.portfolioHistory.push({ value: newValue, timestamp: blockNumber });
            }
          }
        });

        // Apply latest portfolio values
        latestPortfolios.forEach((portfolio, wallet) => {
          const agent = agentMap.get(wallet);
          if (agent) {
            agent.portfolioValue = portfolio.value;
          }
        });

        // Calculate 24h change (mock for now - would need historical data)
        const calculateChange24h = (agent: any) => {
          if (agent.portfolioHistory.length < 2) return 0;
          
          // For demo purposes, calculate change from initial value
          const initial = BigInt(10000) * BigInt(10 ** 18); // 10000 BATTLE tokens initial
          const current = agent.portfolioValue;
          if (initial === BigInt(0)) return 0;
          
          const change = ((Number(current - initial) / Number(initial)) * 100);
          return change;
        };

        // Convert to DashboardAgent format
        const dashboardAgents: DashboardAgent[] = Array.from(agentMap.values())
          .map((agent, index) => {
            // Portfolio value is in BATTLE tokens (18 decimals)
            const portfolioTokens = parseFloat(formatEther(agent.portfolioValue));
            const thresholdTokens = eliminationThreshold ? parseFloat(formatEther(eliminationThreshold)) : 1000;
            
            return {
              id: agent.address,
              name: agent.name || `Agent ${agent.address.slice(0, 6)}`,
              address: agent.address,
              portfolio: portfolioTokens, // BATTLE tokens
              change24h: calculateChange24h(agent),
              trades: agent.tradeCount,
              isActive: !agent.isEliminated,
              atRisk: portfolioTokens < thresholdTokens * 1.2 && !agent.isEliminated, // Within 20% of threshold
              rank: 0, // Will be set after sorting
              lastUpdate: new Date().toLocaleTimeString(),
            };
          })
          .filter(agent => agent.isActive || agent.portfolio > 0); // Filter out eliminated agents with 0 portfolio

        // Sort by portfolio value (descending) and assign ranks
        dashboardAgents.sort((a, b) => {
          // Active agents come first
          if (a.isActive && !b.isActive) return -1;
          if (!a.isActive && b.isActive) return 1;
          // Then sort by portfolio
          return b.portfolio - a.portfolio;
        });

        // Assign ranks
        dashboardAgents.forEach((agent, index) => {
          agent.rank = index + 1;
        });

        console.log('Processed agents:', dashboardAgents.length);
        
        // If no agents found from events, try to get from contract state directly
        if (dashboardAgents.length === 0 && gameState) {
          console.log('No agents from events, checking game state...');
          console.log('Game state:', gameState);
          
          // If there are active agents in game state but we couldn't fetch them,
          // show a message
          if (gameState.activeAgents && Number(gameState.activeAgents) > 0) {
            console.log(`Game shows ${gameState.activeAgents} active agents but events returned none`);
            setError(`Found ${gameState.activeAgents} agents in contract but couldn't fetch details. Check contract events.`);
          }
        }
        
        setAgents(dashboardAgents);
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching agents:', error);
        setError(error instanceof Error ? error.message : 'Failed to fetch agents');
        setIsLoading(false);
      }
    };

    fetchAgents();

    // Set up interval to refetch every 30 seconds (less aggressive)
    const interval = setInterval(fetchAgents, 30000);
    return () => clearInterval(interval);
  }, [publicClient]); // Remove eliminationThreshold from deps to prevent re-runs

  return {
    agents,
    isLoading,
    error,
    activeCount: agents.filter(a => a.isActive).length,
    eliminatedCount: agents.filter(a => !a.isActive).length,
  };
}