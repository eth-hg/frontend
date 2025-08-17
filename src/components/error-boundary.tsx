'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-2 border-red-500">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-2">
                <AlertTriangle className="h-12 w-12 text-red-500" />
              </div>
              <CardTitle className="text-red-500">Something went wrong</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-foreground/60 text-center">
                An error occurred while loading the dashboard. This might be due to:
              </p>
              
              <ul className="text-xs space-y-1 text-foreground/60">
                <li>• Network connectivity issues</li>
                <li>• Smart contract connection problems</li>
                <li>• Invalid contract addresses</li>
                <li>• RPC endpoint issues</li>
              </ul>

              {this.state.error && (
                <div className="p-2 bg-red-500/10 rounded border border-red-500/20">
                  <p className="text-xs font-mono text-red-500">
                    {this.state.error.message}
                  </p>
                </div>
              )}

              <Button
                onClick={() => window.location.reload()}
                className="w-full bg-red-500 text-white hover:bg-red-600"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Reload Page
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Hook-based error handler for contract errors
export function ContractError({ error, retry }: { error: Error | null; retry?: () => void }) {
  if (!error) return null;

  const getErrorMessage = (error: Error): string => {
    const message = error.message.toLowerCase();
    
    if (message.includes('user rejected')) {
      return 'Transaction was rejected by user';
    }
    if (message.includes('insufficient funds')) {
      return 'Insufficient funds for transaction';
    }
    if (message.includes('execution reverted')) {
      return 'Transaction failed - contract conditions not met';
    }
    if (message.includes('network')) {
      return 'Network connection error';
    }
    if (message.includes('contract')) {
      return 'Smart contract error';
    }
    
    return 'An unexpected error occurred';
  };

  const getErrorSeverity = (error: Error): 'warning' | 'error' => {
    const message = error.message.toLowerCase();
    
    if (message.includes('user rejected') || message.includes('insufficient funds')) {
      return 'warning';
    }
    
    return 'error';
  };

  const severity = getErrorSeverity(error);
  const friendlyMessage = getErrorMessage(error);

  return (
    <div className={`p-3 rounded-lg border-2 ${
      severity === 'error' 
        ? 'bg-red-500/10 border-red-500/20' 
        : 'bg-yellow-500/10 border-yellow-500/20'
    }`}>
      <div className="flex items-start space-x-2">
        <AlertTriangle className={`h-4 w-4 mt-0.5 ${
          severity === 'error' ? 'text-red-500' : 'text-yellow-500'
        }`} />
        <div className="flex-1 space-y-1">
          <p className={`text-sm font-medium ${
            severity === 'error' ? 'text-red-500' : 'text-yellow-500'
          }`}>
            {friendlyMessage}
          </p>
          
          <details className="text-xs text-foreground/60">
            <summary className="cursor-pointer">Technical details</summary>
            <p className="mt-1 font-mono bg-background/50 p-2 rounded text-xs">
              {error.message}
            </p>
          </details>
          
          {retry && (
            <Button
              onClick={retry}
              size="sm"
              variant="outline"
              className="mt-2 text-xs"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// Loading component for contract data
export function ContractLoading({ message = 'Loading contract data...' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center p-8 space-x-2">
      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-main"></div>
      <span className="text-sm text-foreground/60">{message}</span>
    </div>
  );
}

// Network status indicator
export function NetworkStatus({ isConnected, chainName }: { isConnected: boolean; chainName?: string }) {
  return (
    <div className="flex items-center space-x-2">
      <div className={`h-2 w-2 rounded-full ${
        isConnected ? 'bg-green-500' : 'bg-red-500'
      }`}></div>
      <span className="text-xs text-foreground/60">
        {isConnected ? `Connected to ${chainName || 'Network'}` : 'Disconnected'}
      </span>
    </div>
  );
}