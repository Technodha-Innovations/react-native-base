// created by Lakshit Desai
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../core/auth/AuthProvider';
import { screens } from './screenRegistry';
import { getAvailableScreens } from './routes';
import { workspaceTabs } from './workspaceRoutes';

const Tabs = createBottomTabNavigator();
const hideNativeTabBar = () => null;

export default function WorkspaceNavigator() {
  const auth = useAuth();
  const order = new Map(workspaceTabs.map((tab, index) => [tab.name, index]));
  const available = getAvailableScreens(screens, auth)
    .filter(screen => screen.workspaceTab)
    .sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99));
  return (
    <Tabs.Navigator
      initialRouteName={available[0]?.name}
      backBehavior="initialRoute"
      tabBar={hideNativeTabBar}
      screenOptions={{ headerShown: false, animation: 'none' }}
    >
      {available.map(screen => (
        <Tabs.Screen
          key={screen.name}
          name={screen.name}
          component={screen.component}
          options={screen.options}
        />
      ))}
    </Tabs.Navigator>
  );
}
