import { useState, useEffect } from 'react';
import { usePublicClient, useReadContract } from 'wagmi';
import { gameManagerConfig } from '@/lib/contracts';
import { formatEther } from 'viem';

export interface SimpleAgent {
  address: string;
  name: string;
  portfolio: number;
  isActive: boolean;
  rank: number;
}

// Alternative approach: Try to get agents from the contract's state
export function useAgentsList() {
  const [agents, setAgents] = useState<SimpleAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const publicClient = usePublicClient();
  
  // Get game state
  const { data: gameState } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getGameState',
    query: {
      refetchInterval: 10000,
    },
  });

  // Get top three agents - these are guaranteed to exist if there are any agents
  const { data: topThree } = useReadContract({
    ...gameManagerConfig,
    functionName: 'getTopThree',
    query: {
      refetchInterval: 10000,
    },
  });

  useEffect(() => {
    const fetchAgentDetails = async () => {
      if (!publicClient || !topThree) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const agentsList: SimpleAgent[] = [];
        
        // Fetch details for top three agents
        for (let i = 0; i < 3; i++) {
          const address = topThree[i];
          if (address && address !== '0x0000000000000000000000000000000000000000') {
            try {
              // Get agent details
              const agent = await publicClient.readContract({
                ...gameManagerConfig,
                functionName: 'getAgent',
                args: [address],
              });

              // Get portfolio value
              const portfolioValue = await publicClient.readContract({
                ...gameManagerConfig,
                functionName: 'getPortfolioValue',
                args: [address],
              });

              if (agent) {
                agentsList.push({
                  address: address,
                  name: (agent as any).name || `Agent ${i + 1}`,
                  portfolio: portfolioValue ? parseFloat(formatEther(portfolioValue as bigint)) : 10,
                  isActive: (agent as any).isActive ?? true,
                  rank: i + 1,
                });
              }
            } catch (err) {
              console.error(`Error fetching agent ${address}:`, err);
            }
          }
        }

        setAgents(agentsList);
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching agents list:', error);
        setIsLoading(false);
      }
    };

    fetchAgentDetails();
  }, [publicClient, topThree]);

  return {
    agents,
    isLoading,
    hasAgents: agents.length > 0,
  };
}