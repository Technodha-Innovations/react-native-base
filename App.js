// created by Lakshit Desai
import React, { useState, useEffect } from 'react';
import { StatusBar, View, StyleSheet } from 'react-native';
import { AppProviders } from './src/app/AppProviders';
import { bootstrap } from './src/app/AppBootstrap';
import { useAppLifecycle } from './src/app/AppLifecycle';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/core/errors/ErrorBoundary';
import {
  ActivityLoader,
  ErrorState,
} from './src/components/common/CommonComponents';
import { useTheme } from './src/designSystem/ThemeProvider';
function Application() {
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const t = useTheme();
  useAppLifecycle();
  useEffect(() => {
    let mounted = true;
    setStatus('loading');
    bootstrap()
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
        <ActivityLoader label="Preparing application" />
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
