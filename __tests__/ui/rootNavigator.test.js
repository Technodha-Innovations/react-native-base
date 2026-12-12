// created by Lakshit Desai
import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import { RootNavigator } from '../../src/navigation/RootNavigator';
import { screens } from '../../src/navigation/screenRegistry';
import { useAuth } from '../../src/core/auth/AuthProvider';

jest.mock('../../src/core/auth/AuthProvider', () => ({ useAuth: jest.fn() }));
jest.mock('@react-navigation/native', () => ({
  DefaultTheme: { colors: {} },
  DarkTheme: { colors: {} },
  NavigationContainer: ({ children }) => children,
  createNavigationContainerRef: () => ({ isReady: () => false }),
}));
jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }) => children,
    Screen: ({ component: Component }) => <Component />,
  }),
}));
jest.mock('@react-navigation/bottom-tabs', () => ({
  createBottomTabNavigator: () =>
    require('@react-navigation/native-stack').createNativeStackNavigator(),
}));
const registeredScreens = screens.slice();
beforeEach(() => {
  screens.length = 0;
  useAuth.mockReturnValue({ enabled: false, authenticated: false });
});
afterEach(() => {
  screens.splice(0, screens.length, ...registeredScreens);
});
const wrap = () =>
  render(
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>,
  );
test('empty base renders a blank surface without demo screens or navigation', () => {
  const screen = wrap();
  expect(screen.toJSON().type).toBe('View');
  expect(screen.toJSON().children).toBeNull();
});
test('registering a client screen displays that component directly', () => {
  function OwnScreen() {
    return <Text>My own screen</Text>;
  }
  screens.push({ name: 'MyScreen', component: OwnScreen });
  expect(wrap().getByText('My own screen')).toBeTruthy();
});
