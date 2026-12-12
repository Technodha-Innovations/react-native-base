// created by Lakshit Desai
import React, { useState } from 'react';
import { Linking, View, StyleSheet } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  getStateFromPath,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../designSystem/ThemeProvider';
import { useAuth } from '../core/auth/AuthProvider';
import { navigationRef, flushNavigation } from './navigationService';
import {
  getAvailableScreens,
  validateLink,
  validateScreenDefinitions,
} from './routes';
import { screens } from './screenRegistry';
import config from '../config/runtimeConfig';
import WorkspaceNavigator from './WorkspaceNavigator';
import WorkspaceFrame from '../components/workspace/WorkspaceFrame';
import {
  workspacePages,
  workspaceLinkingConfig,
  withWorkspaceHistory,
} from './workspaceRoutes';
const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
export function RootNavigator() {
  const [navigationState, setNavigationState] = useState(null);
  const theme = useTheme();
  const auth = useAuth();
  validateScreenDefinitions(screens);
  const available = getAvailableScreens(screens, auth);
  if (!available.length) return <View style={styles.empty} />;
  const workspaceTabs = available.filter(screen => screen.workspaceTab);
  const routes = available.flatMap(screen =>
    screen.workspaceTab
      ? screen === workspaceTabs[0]
        ? [{ name: 'Workspace', component: WorkspaceNavigator }]
        : []
      : [screen],
  );
  const baseTheme = theme.dark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
    },
  };
  const linking = {
    prefixes: [
      config.navigation.scheme + '://',
      ...config.navigation.universalLinks.map(host => 'https://' + host),
    ],
    config: workspaceLinkingConfig(available),
    getStateFromPath(path, options) {
      const state = getStateFromPath(path, options);
      return workspaceTabs.length ? withWorkspaceHistory(state) : state;
    },
    async getInitialURL() {
      const url = await Linking.getInitialURL();
      return url && validateLink(url, config.navigation, available)
        ? url
        : null;
    },
    subscribe(listener) {
      const subscription = Linking.addEventListener('url', ({ url }) => {
        if (validateLink(url, config.navigation, available)) listener(url);
      });
      return () => subscription.remove();
    },
  };
  const Navigator =
    !workspaceTabs.length && config.navigation.layout === 'tabs' ? Tabs : Stack;
  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        setNavigationState(navigationRef.getRootState());
        flushNavigation();
      }}
      onStateChange={setNavigationState}
      theme={navigationTheme}
      linking={linking}
    >
      <WorkspaceFrame
        enabled={workspaceTabs.length > 0}
        navigation={navigationRef}
        state={navigationState}
      >
        <Navigator.Navigator
          key={`${auth.enabled}:${auth.authenticated}`}
          screenOptions={{ headerShown: false }}
        >
          {routes.map(screen => (
            <Navigator.Screen
              key={screen.name}
              name={screen.name}
              component={screen.component}
              options={
                workspaceTabs.length &&
                (screen.name === 'Workspace' ||
                  Object.hasOwn(workspacePages, screen.name))
                  ? { ...screen.options, animation: 'none' }
                  : screen.options
              }
            />
          ))}
        </Navigator.Navigator>
      </WorkspaceFrame>
    </NavigationContainer>
  );
}
const styles = StyleSheet.create({ empty: { flex: 1 } });
