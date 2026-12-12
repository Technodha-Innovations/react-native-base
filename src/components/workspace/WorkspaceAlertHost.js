// created by Lakshit Desai
import React, { useEffect } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWorkspaceAlertStore } from './workspaceAlerts';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';

export default function WorkspaceAlertHost() {
  const alert = useWorkspaceAlertStore(state => state.queue[0]);
  const { fontScale } = useWindowDimensions();
  useEffect(() => {
    if (alert) Keyboard.dismiss();
  }, [alert]);
  if (!alert) return null;
  const destructive = alert.buttons.some(
    button => button.style === 'destructive',
  );
  const dismiss = () => useWorkspaceAlertStore.getState().dismiss(alert.id);
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.overlay}>
        <Pressable
          accessibilityLabel="Dismiss alert"
          accessibilityRole="button"
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessible={alert.options.cancelable !== false}
        />
        <View
          accessibilityViewIsModal
          testID="workspace-alert"
          style={styles.card}
        >
          <ScrollView bounces={false} contentContainerStyle={styles.content}>
            <View
              style={[
                styles.icon,
                destructive && { backgroundColor: '#FFF0F1' },
              ]}
            >
              <Text
                accessible={false}
                style={[styles.symbol, destructive && { color: c.danger }]}
              >
                {destructive ? '!' : 'i'}
              </Text>
            </View>
            <Text accessibilityRole="header" style={styles.title}>
              {alert.title}
            </Text>
            {alert.message ? (
              <Text accessibilityLiveRegion="assertive" style={styles.message}>
                {alert.message}
              </Text>
            ) : null}
          </ScrollView>
          <View
            style={[
              styles.actions,
              (alert.buttons.length > 2 || fontScale > 1.3) && {
                flexDirection: 'column',
              },
            ]}
          >
            {alert.buttons.map((button, index) => {
              const primary =
                button.style !== 'cancel' &&
                (button.style === 'destructive' ||
                  index === alert.buttons.length - 1);
              return (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={button.text || 'OK'}
                  onPress={() =>
                    useWorkspaceAlertStore.getState().respond(alert.id, index)
                  }
                  style={[
                    styles.button,
                    primary && {
                      backgroundColor:
                        button.style === 'destructive' ? c.danger : c.primary,
                      borderColor: 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[styles.buttonText, primary && { color: 'white' }]}
                  >
                    {button.text || 'OK'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(17,22,56,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: c.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: c.border,
    boxShadow: '0px 16px 48px rgba(17,22,56,0.2)',
    overflow: 'hidden',
  },
  content: { padding: 24, gap: 14 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: c.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: {
    fontFamily: f.bold,
    fontSize: 24,
    lineHeight: 32,
    color: c.primary,
  },
  title: { fontFamily: f.bold, color: c.text, fontSize: 20, lineHeight: 28 },
  message: {
    fontFamily: f.regular,
    color: c.muted,
    fontSize: 14,
    lineHeight: 22,
  },
  actions: { flexDirection: 'row', gap: 10, padding: 20, paddingTop: 0 },
  button: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontFamily: f.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: c.text,
    textAlign: 'center',
  },
});
