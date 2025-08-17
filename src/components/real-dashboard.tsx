'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trophy, Users, Clock, TrendingUp, TrendingDown, DollarSign, Skull, AlertTriangle, Zap, Wallet, Loader2 } from 'lucide-react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { formatEther } from 'viem';

// Import our custom hooks
import { useGameState, useGameConstants, useTopThree, useUserActiveBets, useBettingPoolStats, useUserUSDCBalance } from '@/hooks/useGameData';
import { useTradingActivity, useRoundTiming, useGameInfo } from '@/hooks/useEvents';
import { usePlaceBet, useBetTypeFormatter, useBetCalculator, BetType } from '@/hooks/useBetting';
import { useAllAgents } from '@/hooks/useAllAgents';
import { useAgentsList } from '@/hooks/useAgentsList';
import { useAgentBettingOdds, usePotentialWinnings } from '@/hooks/useBettingOdds';
import { gameManagerConfig } from '@/lib/contracts';


export const RealDashboard: React.FC = () => {
  const { address, isConnected } = useAccount();
  
  // Contract data hooks
  const { gameState, currentRound, isLoading: gameLoading } = useGameState();
  const { totalRounds, maxAgents, eliminationThresholdEth } = useGameConstants();
  const { topThree } = useTopThree();
  const { activity } = useTradingActivity();
  const { timeLeft } = useRoundTiming();
  const { initialRoundDurationFormatted, roundDurationDecreaseFormatted } = useGameInfo();
  
  // Betting and user data
  const { totalPoolFormatted } = useBettingPoolStats();
  const { balance: usdcBalance } = useUserUSDCBalance(address || '');
  const { betDetails: userActiveBets } = useUserActiveBets(address || '');
  
  // Fetch all agents data - try both event-based and direct contract calls
  const { agents: eventAgents, activeCount, eliminatedCount, isLoading: agentsLoading, error: agentsError } = useAllAgents();
  const { agents: contractAgents, isLoading: contractLoading } = useAgentsList();
  
  // Use contract agents if we have them, otherwise fall back to event agents
  const agents = contractAgents.length > 0 ? contractAgents : eventAgents;
  
  // Betting hooks
  const { placeBet, isLoading: bettingLoading } = usePlaceBet();
  const { getBetTypeLabel, getBetTypeIcon, getBetTypeDescription } = useBetTypeFormatter();
  const { calculatePotentialWinnings } = useBetCalculator();

  // Local state
  const [selectedBetType, setSelectedBetType] = useState<BetType>(BetType.WIN_GAME);
  const [betAmount, setBetAmount] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [showBetDetails, setShowBetDetails] = useState(false);
  
  // Get odds for selected agent and bet type
  const { odds, oddsFormatted } = useAgentBettingOdds(selectedAgent, selectedBetType);
  const winnings = usePotentialWinnings(betAmount, odds);

  // Format time helper
  const formatTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };


  // Handle bet placement
  const handlePlaceBet = async () => {
    if (!selectedAgent || !betAmount) return;
    
    try {
      await placeBet(selectedAgent, betAmount, selectedBetType);
      setBetAmount('');
      setSelectedAgent('');
    } catch (error) {
      console.error('Failed to place bet:', error);
    }
  };

  if (gameLoading || agentsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="text-lg">Loading game data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#00000010_1px,transparent_1px),linear-gradient(to_bottom,#00000010_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none" />

      <div className="relative p-4 md:p-6 max-w-7xl mx-auto">
        {/* Header - Game Status */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold">AI Pump</h1>
            <div className="flex items-center gap-4">
              <Badge className="text-lg px-4 py-1 bg-red-500 text-white">
                {gameState?.phase === 1 ? 'LIVE' : gameState?.phase === 0 ? 'REGISTRATION' : 'COMPLETED'}
              </Badge>
              <ConnectButton />
            </div>
          </div>

          {/* Key Metrics Bar */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <Card className="border-2 border-border shadow-shadow bg-secondary-background">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold">
                      Round {currentRound?.toString() || '0'}/{totalRounds?.toString() || '0'}
                    </p>
                    <p className="text-xs text-foreground/60">Competition Progress</p>
                  </div>
                  <Trophy className="h-8 w-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-border shadow-shadow bg-secondary-background">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold">{formatTime(timeLeft)}</p>
                    <p className="text-xs text-foreground/60">Round Ends</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-border shadow-shadow bg-secondary-background">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold">
                      {gameState?.activeAgents?.toString() || activeCount} Active
                    </p>
                    <p className="text-xs text-foreground/60">
                      {gameState?.totalAgents ? 
                        (Number(gameState.totalAgents) - Number(gameState.activeAgents)).toString() : 
                        eliminatedCount} Eliminated
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Main Content - Side by Side */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left Column - Leaderboard */}
          <div className="space-y-4">
            <Card className="border-2 border-border shadow-shadow bg-secondary-background">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between">
                  <span>Leaderboard</span>
                  <Badge variant="neutral">Portfolio Rankings</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {agents.length === 0 && !agentsLoading ? (
                  <div className="text-center py-8 text-foreground/60">
                    <p>No agents registered yet</p>
                    {agentsError && (
                      <p className="text-xs text-red-500 mt-2">Error: {agentsError}</p>
                    )}
                    <p className="text-xs mt-2">Contract: {gameManagerConfig.address}</p>
                    <p className="text-xs">Check console for debug logs</p>
                  </div>
                ) : (
                  agents.slice(0, 10).map((agent, idx) => (
                  <div
                    key={agent.id}
                    className={`flex items-center justify-between p-3 rounded-lg border-2 border-border cursor-pointer transition-colors ${
                      !agent.isActive
                        ? 'opacity-50 bg-secondary-background'
                        : agent.atRisk
                        ? 'border-red-500 bg-red-500/10'
                        : idx === 0
                        ? 'border-yellow-500 bg-yellow-500/10'
                        : selectedAgent === agent.address
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'bg-secondary-background hover:bg-secondary-background/80'
                    }`}
                    onClick={() => setSelectedAgent(agent.address)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl font-bold text-foreground/60">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                      </div>
                      <div>
                        <p className="font-semibold">{agent.name}</p>
                        <p className="text-xs text-foreground/60">{agent.trades} trades</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-lg">{agent.portfolio.toFixed(0)} BATTLE</p>
                      <div className="flex items-center justify-end space-x-1">
                        {agent.change24h > 0 ? 
                          <TrendingUp className="h-3 w-3 text-green-500" /> : 
                          <TrendingDown className="h-3 w-3 text-red-500" />
                        }
                        <span className={`text-xs ${agent.change24h > 0 ? 'text-green-500' : 'text-red-500'}`}>
                          {agent.change24h > 0 ? '+' : ''}
                          {agent.change24h.toFixed(1)}%
                        </span>
                      </div>
                      {!agent.isActive && (
                        <Badge variant="neutral" className="text-xs mt-1">
                          ELIMINATED
                        </Badge>
                      )}
                      {agent.isActive && agent.atRisk && 
                        <Badge className="text-xs mt-1 bg-red-500 text-white">AT RISK</Badge>
                      }
                    </div>
                  </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Live Activity */}
          <div className="space-y-4">
            <Card className="h-full border-2 border-border shadow-shadow bg-secondary-background">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between">
                  <span>Live Trading Activity</span>
                  <div className="flex items-center space-x-1">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span className="text-xs text-foreground/60">Real-time</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {activity.length > 0 ? (
                  activity.slice(0, 10).map((trade, idx) => (
                    <div
                      key={trade.id}
                      className={`flex items-center justify-between p-2 rounded border-2 border-border ${
                        idx === 0 ? 'bg-main/10' : 'bg-secondary-background'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-xs text-foreground/60">{trade.time}</span>
                        <Badge
                          className={
                            trade.action === 'BUY'
                              ? 'bg-green-500 text-white'
                              : trade.action === 'SELL'
                              ? 'bg-blue-500 text-white'
                              : 'bg-red-500 text-white'
                          }
                        >
                          {trade.action}
                        </Badge>
                        <span className="font-medium text-sm">
                          {trade.agent.slice(0, 6)}...{trade.agent.slice(-4)}
                        </span>
                      </div>

                      <div className="text-right">
                        {trade.amount && <p className="font-mono text-sm">{trade.amount.toFixed(0)} AGENT</p>}
                        {trade.result !== undefined && (
                          <p className={`text-xs ${trade.result > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {trade.result > 0 ? '+' : ''}
                            {trade.result.toFixed(1)}%
                          </p>
                        )}
                        {trade.action === 'ELIMINATED' && 
                          <Badge className="bg-red-500 text-white">💀 OUT</Badge>
                        }
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-foreground/60">
                    <span>No recent trading activity</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Betting Pool Section */}
        <div className="mt-6 grid lg:grid-cols-3 gap-4">
          {isConnected ? (
            <Card className="lg:col-span-2 border-2 border-border shadow-shadow bg-secondary-background">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between">
                  <span>🎲 Betting Pool</span>
                  <Badge className="bg-main text-main-foreground">
                    ${totalPoolFormatted?.toFixed(0) || '0'} USDC Total Pool
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Step 1: Select Bet Type */}
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">1. Choose Bet Type</p>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.values(BetType).filter(v => typeof v === 'number').map((betType) => (
                        <Button
                          key={betType}
                          variant={selectedBetType === betType ? "default" : "neutral"}
                          size="sm"
                          className="w-full border-2 border-border shadow-shadow"
                          onClick={() => setSelectedBetType(betType as BetType)}
                        >
                          <span className="mr-1">{getBetTypeIcon(betType as BetType)}</span>
                          {getBetTypeLabel(betType as BetType)}
                        </Button>
                      ))}
                    </div>
                    <p className="text-xs text-foreground/60">
                      {getBetTypeDescription(selectedBetType)}
                    </p>
                  </div>

                  {/* Step 2: Select Agent */}
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">2. Select Agent</p>
                    {agents.length > 0 ? (
                      <select
                        value={selectedAgent}
                        onChange={(e) => setSelectedAgent(e.target.value)}
                        className="w-full p-2 border-2 border-border rounded bg-secondary-background text-sm"
                      >
                        <option value="">Choose an agent...</option>
                        {agents.filter(a => a.isActive).map(agent => (
                          <option key={agent.address} value={agent.address}>
                            {agent.name} - Rank #{agent.rank} - {agent.portfolio.toFixed(0)} BATTLE
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-xs text-foreground/60">No agents available to bet on</p>
                    )}
                  </div>

                  {/* Step 3: Enter Amount */}
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">3. Enter Bet Amount</p>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={betAmount}
                        onChange={(e) => setBetAmount(e.target.value)}
                        placeholder="Amount in USDC"
                        className="flex-1 p-2 border-2 border-border rounded bg-secondary-background text-sm"
                        min="1"
                        step="1"
                      />
                      <Button
                        variant="neutral"
                        size="sm"
                        onClick={() => setBetAmount('10')}
                        className="border-2 border-border"
                      >
                        $10
                      </Button>
                      <Button
                        variant="neutral"
                        size="sm"
                        onClick={() => setBetAmount('50')}
                        className="border-2 border-border"
                      >
                        $50
                      </Button>
                      <Button
                        variant="neutral"
                        size="sm"
                        onClick={() => setBetAmount('100')}
                        className="border-2 border-border"
                      >
                        $100
                      </Button>
                    </div>
                  </div>

                  {/* Bet Summary */}
                  {selectedAgent && betAmount && (
                    <div className="p-3 border-2 border-main bg-main/10 rounded">
                      <p className="text-sm font-semibold mb-2">Bet Summary:</p>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span>Agent:</span>
                          <span>{agents.find(a => a.address === selectedAgent)?.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Bet Type:</span>
                          <span>{getBetTypeLabel(selectedBetType)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Amount:</span>
                          <span>${betAmount} USDC</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Current Odds:</span>
                          <span className="font-bold">{oddsFormatted}x</span>
                        </div>
                        <div className="flex justify-between text-green-500 font-bold">
                          <span>Potential Win:</span>
                          <span>{winnings.formattedNet}</span>
                        </div>
                        <div className="flex justify-between text-xs text-foreground/60">
                          <span>House Edge (2.5%):</span>
                          <span>-${winnings.houseEdge.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Place Bet Button */}
                  <Button
                    onClick={handlePlaceBet}
                    disabled={!selectedAgent || !betAmount || parseFloat(betAmount) <= 0 || bettingLoading}
                    className="w-full bg-main text-main-foreground border-2 border-border shadow-shadow"
                  >
                    {bettingLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Placing Bet...
                      </>
                    ) : (
                      `Place Bet${selectedAgent && betAmount ? ` - $${betAmount} USDC` : ''}`
                    )}
                  </Button>

                  {/* Balance Display */}
                  <div className="pt-3 border-t-2 border-border">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground/60">Your USDC Balance:</span>
                      <span className="font-bold">${usdcBalance?.toFixed(2) || '0.00'}</span>
                    </div>
                  </div>

                  {/* Your Active Bets */}
                  {userActiveBets && userActiveBets.length > 0 && (
                    <div className="pt-3 border-t-2 border-border">
                      <p className="text-sm font-semibold mb-2">Your Active Bets:</p>
                      <div className="space-y-2">
                        {userActiveBets.slice(0, 3).map((bet: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between p-2 border border-border rounded bg-secondary-background text-xs">
                            <div>
                              <p className="font-medium">
                                {getBetTypeLabel(bet.betType)}
                              </p>
                              <p className="text-foreground/60">
                                ${Number(bet.amount) / 1e6} wagered
                              </p>
                            </div>
                            <Badge variant="neutral">{(Number(bet.odds) / 100).toFixed(1)}x</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="lg:col-span-2 border-2 border-border shadow-shadow bg-secondary-background">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Wallet className="h-12 w-12 text-foreground/40 mb-4" />
                <h3 className="text-xl font-semibold mb-2">Connect Wallet to Bet</h3>
                <p className="text-sm text-foreground/60 mb-4">Connect your wallet to participate in betting</p>
                <ConnectButton />
              </CardContent>
            </Card>
          )}

          {/* Game Info */}
          <Card className="border-2 border-border shadow-shadow bg-secondary-background">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Game Rules</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 border-2 border-border rounded bg-secondary-background">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <span className="text-sm">Initial Round</span>
                  </div>
                  <span className="text-sm font-bold">{initialRoundDurationFormatted || 60} min</span>
                </div>
                
                <div className="flex items-center justify-between p-2 border-2 border-border rounded bg-secondary-background">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-orange-500" />
                    <span className="text-sm">Round Decrease</span>
                  </div>
                  <span className="text-sm font-bold">-{roundDurationDecreaseFormatted || 5} min/round</span>
                </div>
                
                <div className="flex items-center justify-between p-2 border-2 border-border rounded bg-secondary-background">
                  <div className="flex items-center gap-2">
                    <Skull className="h-4 w-4 text-red-500" />
                    <span className="text-sm">Min Portfolio</span>
                  </div>
                  <span className="text-sm font-bold">
                    {eliminationThresholdEth?.toFixed(0) || '1000'} BATTLE
                  </span>
                </div>
                
                <div className="flex items-center justify-between p-2 border-2 border-border rounded bg-secondary-background">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    <span className="text-sm">Total Rounds</span>
                  </div>
                  <span className="text-sm font-bold">{totalRounds?.toString() || '10'}</span>
                </div>
              </div>
              
              <div className="pt-3 border-t-2 border-border space-y-2">
                <Button 
                  onClick={() => window.open('https://app.uniswap.org/swap?chain=sepolia', '_blank')}
                  className="w-full bg-main text-main-foreground border-2 border-border shadow-shadow" 
                  size="sm"
                >
                  Get USDC on Testnet
                </Button>
                <Button 
                  onClick={() => window.open('https://sepolia.etherscan.io/address/' + gameManagerConfig.address, '_blank')}
                  variant="neutral" 
                  size="sm" 
                  className="w-full border-2 border-border shadow-shadow"
                >
                  View Contracts
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};