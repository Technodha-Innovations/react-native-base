// created by Lakshit Desai
import React, { useState, useEffect } from 'react';
import { StatusBar, View, StyleSheet } from 'react-native';
import { AppProviders } from './src/app/AppProviders';
import { bootstrap } from './src/app/AppBootstrap';
import { useAppLifecycle } from './src/app/AppLifecycle';
import { useExitConfirmation } from './src/app/useExitConfirmation';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/core/errors/ErrorBoundary';
import { ErrorState } from './src/components/common/CommonComponents';
import SplashScreen from './src/components/common/SplashScreen';
import { useTheme } from './src/designSystem/ThemeProvider';
// Automated tests start immediately; people see the splash for a moment.
const splashMinimumMs = process.env.NODE_ENV === 'test' ? 0 : 1200;
function Application() {
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const t = useTheme();
  useAppLifecycle();
  useExitConfirmation();
  useEffect(() => {
    let mounted = true;
    setStatus('loading');
    // Keep the splash up briefly so it never flashes on fast starts.
    const shown = new Promise(resolve => setTimeout(resolve, splashMinimumMs));
    Promise.all([bootstrap(), shown])
      .then(() => {
        if (mounted) setStatus('ready');
      })
      .catch(() => {
        if (mounted) setStatus('failed');
      });
    return () => {
      mounted = false;
    };
  }, [attempt]);
  return (
    <View
      testID="app-root"
      style={[styles.root, { backgroundColor: t.background }]}
    >
      <StatusBar barStyle={t.dark ? 'light-content' : 'dark-content'} />
      {status === 'loading' ? (
        <SplashScreen />
      ) : status === 'failed' ? (
        <ErrorState
          title="Application could not start"
          onAction={() => setAttempt(v => v + 1)}
        />
      ) : (
        <RootNavigator />
      )}
    </View>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <AppProviders>
        <Application />
      </AppProviders>
    </ErrorBoundary>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1 },
});
