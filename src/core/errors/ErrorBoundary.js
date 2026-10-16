// created by Lakshit Desai
import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';
import { logger } from '../../services/runtime';
import { recordError } from '../crashReporting/crashReportingService';
export class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    logger.error('ui.crash', { name: error.name });
    recordError(error);
  }
  render() {
    if (this.state.error)
      return (
        <View style={styles.container}>
          <Text accessibilityRole="alert">Something went wrong.</Text>
          <Button
            title="Try again"
            onPress={() => this.setState({ error: null })}
          />
        </View>
      );
    return this.props.children;
  }
}
const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
});
