// created by Lakshit Desai
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../core/api/queryClient';
import { ThemeProvider } from '../designSystem/ThemeProvider';
import { NetworkProvider } from '../core/network/NetworkProvider';
import { AuthProvider } from '../core/auth/AuthProvider';
import WorkspaceAlertHost from '../components/workspace/WorkspaceAlertHost';
import StudioGenerationMonitor from '../components/workspace/StudioGenerationMonitor';
export function AppProviders({ children }) {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <NetworkProvider>
            <AuthProvider>
              {children}
              <StudioGenerationMonitor />
              <WorkspaceAlertHost />
            </AuthProvider>
          </NetworkProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
