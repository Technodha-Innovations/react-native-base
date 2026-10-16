// created by Lakshit Desai
import React from 'react';
import { Linking, View, StyleSheet } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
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
const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
export function RootNavigator() {
  const theme = useTheme();
  const auth = useAuth();
  validateScreenDefinitions(screens);
  const available = getAvailableScreens(screens, auth);
  if (!available.length) return <View style={styles.empty} />;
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
    config: {
      screens: Object.fromEntries(
        available.map(screen => [
          screen.name,
          screen.path || screen.name.toLowerCase(),
        ]),
      ),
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
  const Navigator = config.navigation.layout === 'tabs' ? Tabs : Stack;
  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={flushNavigation}
      theme={navigationTheme}
      linking={linking}
    >
      <Navigator.Navigator
        key={`${auth.enabled}:${auth.authenticated}`}
        screenOptions={{ headerShown: false }}
      >
        {available.map(screen => (
          <Navigator.Screen
            key={screen.name}
            name={screen.name}
            component={screen.component}
            options={screen.options}
          />
        ))}
      </Navigator.Navigator>
    </NavigationContainer>
  );
}
const styles = StyleSheet.create({ empty: { flex: 1 } });
