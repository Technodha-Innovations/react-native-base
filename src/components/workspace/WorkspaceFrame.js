// created by Lakshit Desai
import React, { useEffect, useState } from 'react';
import { Keyboard, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WorkspaceHeader, WorkspaceNavigation } from './WorkspaceComponents';
import { getActiveWorkspaceTab } from '../../navigation/workspaceNavigation';
import { workspacePages } from '../../navigation/workspaceRoutes';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';
import { WorkspaceFrameContext } from './WorkspaceFrameContext';

export default function WorkspaceFrame({
  enabled,
  navigation,
  state,
  children,
}) {
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const current = state?.routes?.[state.index ?? 0];
  const visible =
    enabled &&
    (current?.name === 'Workspace' ||
      Object.hasOwn(workspacePages, current?.name));
  useEffect(() => {
    if (!enabled) return;
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true)),
      Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false)),
    ];
    return () => subscriptions.forEach(subscription => subscription.remove());
  }, [enabled]);

  return (
    <WorkspaceFrameContext.Provider value={enabled}>
      <SafeAreaView
        edges={visible ? ['top', 'left', 'right'] : []}
        style={[styles.frame, visible && styles.workspace]}
      >
        {visible ? (
          <>
            <StatusBar barStyle="dark-content" />
            <WorkspaceHeader navigation={navigation} />
          </>
        ) : null}
        <View style={styles.frame}>{children}</View>
        {visible && !keyboardVisible ? (
          <WorkspaceNavigation
            navigation={navigation}
            active={getActiveWorkspaceTab(state)}
          />
        ) : null}
      </SafeAreaView>
    </WorkspaceFrameContext.Provider>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  workspace: { backgroundColor: c.background },
});
