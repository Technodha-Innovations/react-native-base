// created by Lakshit Desai
import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { act, render, fireEvent, within } from '@testing-library/react-native';
import App from '../../App';
import {
  AppText,
  AppButton,
  SafeAreaScreen,
} from '../../src/components/common/CommonComponents';
import { screens } from '../../src/navigation/screenRegistry';
import { queryClient } from '../../src/core/api/queryClient';
import { demoCredentials } from '../../src/features/auth/demoLogin';
import { navigationRef } from '../../src/navigation/navigationService';
import { session } from '../../src/services/runtime';
import { workspaceTabs } from '../../src/navigation/workspaceRoutes';

jest.mock('../../src/config/runtimeConfig', () => {
  const actual = jest.requireActual('../../src/config/runtimeConfig');
  return {
    ...actual,
    features: { ...actual.features, auth: true },
    flags: { ...actual.flags, xtensoftApi: false },
    network: { ...actual.network, apiBaseUrl: null },
  };
});
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
}));
jest.mock('../../src/core/storage/nativeStorage', () => {
  let stored = null;
  return {
    preferences: {
      read: jest.fn(async () => null),
      save: jest.fn(async () => {}),
      update: jest.fn(async () => {}),
    },
    cache: { read: jest.fn(async () => null), save: jest.fn(async () => {}) },
    credentials: {
      read: jest.fn(async () => stored),
      save: jest.fn(async value => {
        stored = value;
      }),
      clear: jest.fn(async () => {
        stored = null;
      }),
    },
    offlineStorage: {
      read: jest.fn(async () => null),
      save: jest.fn(async () => {}),
      clear: jest.fn(async () => {}),
      remove: jest.fn(async () => {}),
    },
    clearSessionData: jest.fn(async () => {}),
  };
});
jest.mock('../../src/services/runtime', () => {
  const actual = jest.requireActual('../../src/services/runtime');
  return {
    ...actual,
    login: jest.fn(async () =>
      actual.session.login({
        accessToken: 'application-test',
        refreshToken: null,
        refreshMode: 'cookie',
        expiresAt: Date.now() + 3600000,
        user: { id: 'app-user', first_name: 'Test', last_name: 'User' },
        roles: ['member'],
      }),
    ),
  };
});
function ClientScreen({ navigation }) {
  return (
    <SafeAreaScreen>
      <AppText>Client screen is ready</AppText>
      <AppButton
        title="Open details"
        onPress={() => navigation.navigate('ClientDetails')}
      />
    </SafeAreaScreen>
  );
}
function ClientDetails({ navigation }) {
  return (
    <SafeAreaScreen>
      <AppText>Client details</AppText>
      <AppButton title="Go back" onPress={() => navigation.goBack()} />
    </SafeAreaScreen>
  );
}
const registeredScreens = screens.slice();
let bottomBarGeometry;
beforeEach(async () => {
  screens.length = 0;
  bottomBarGeometry = undefined;
  await act(async () => session.logout());
});
afterEach(async () => {
  screens.splice(0, screens.length, ...registeredScreens);
  queryClient.clear();
  await act(async () => session.logout());
});
function expectBottomNavigation(screen, selected) {
  const bars = screen.getAllByTestId('workspace-bottom-navigation');
  expect(bars).toHaveLength(1);
  expect(within(bars[0]).getAllByRole('tab')).toHaveLength(5);
  const geometry = StyleSheet.flatten(
    screen.getByTestId('workspace-navigation-bar').props.style,
  );
  bottomBarGeometry ||= geometry;
  expect(geometry).toEqual(bottomBarGeometry);
  expect(geometry).toMatchObject({ width: '100%', maxWidth: 448 });
  for (const tab of workspaceTabs)
    expect(
      StyleSheet.flatten(
        screen.getByTestId('navigation-icon-' + tab.name).props.style,
      ),
    ).toMatchObject({ width: 24, height: 24 });
  expect(
    within(bars[0]).getByRole('tab', { name: selected }).props
      .accessibilityState.selected,
  ).toBe(true);
}
async function openLibrary(screen) {
  fireEvent.press(screen.getByRole('tab', { name: 'Account' }));
  fireEvent.press(
    await screen.findByRole('button', { name: 'Content Library' }),
  );
  await screen.findByLabelText('Search library');
}
test('the app opens Sign In on a fresh authenticated-client launch', async () => {
  screens.push(...registeredScreens);
  const screen = render(<App />);
  expect(await screen.findByText('Sign in to your workspace')).toBeTruthy();
  expect(screen.getByLabelText('Email address')).toBeTruthy();
  expect(screen.getByLabelText('Password')).toBeTruthy();
  expect(screen.queryByTestId('workspace-bottom-navigation')).toBeNull();
});
test('login connects the current workspace flow, preserves drafts before submission and signs out', async () => {
  screens.push(...registeredScreens);
  const screen = render(<App />);
  await screen.findByText('Sign in to your workspace');
  fireEvent.changeText(
    screen.getByLabelText('Email address'),
    demoCredentials.email,
  );
  fireEvent.changeText(
    screen.getByLabelText('Password'),
    demoCredentials.password,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByText('Welcome back, Sarah');
  expectBottomNavigation(screen, 'Dashboard');
  fireEvent.press(screen.getByRole('tab', { name: 'Studio' }));
  fireEvent.changeText(await screen.findByLabelText('Model age'), '28');
  fireEvent.press(screen.getByRole('tab', { name: 'Account' }));
  fireEvent.press(screen.getByRole('tab', { name: 'Studio' }));
  expect(screen.getByLabelText('Model age').props.value).toBe('28');
  fireEvent.press(
    screen.getByRole('button', { name: 'Credit balance, 500 credits' }),
  );
  await screen.findByText('Your plan');
  expectBottomNavigation(screen, 'Account');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByLabelText('Model age');

  await openLibrary(screen);
  fireEvent.changeText(screen.getByLabelText('Search library'), 'women');
  const header = screen.getByTestId('workspace-header');
  const footer = screen.getByTestId('workspace-bottom-navigation');
  fireEvent.press(screen.getByRole('button', { name: 'Review women Kurti' }));
  await screen.findByText('Asset Details');
  expectBottomNavigation(screen, 'Account');
  expect(screen.getByTestId('workspace-header')).toBe(header);
  expect(screen.getByTestId('workspace-bottom-navigation')).toBe(footer);
  fireEvent.press(screen.getByRole('button', { name: 'Open image full size' }));
  fireEvent.press(await screen.findByRole('button', { name: 'Close preview' }));
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  expect((await screen.findByLabelText('Search library')).props.value).toBe(
    'women',
  );

  fireEvent.press(screen.getByRole('tab', { name: 'Account' }));
  fireEvent.press(
    await screen.findByRole('button', { name: 'Profile & Security' }),
  );
  fireEvent.changeText(await screen.findByLabelText('Full name'), 'Demo User');
  fireEvent.press(screen.getByRole('button', { name: 'Save profile' }));
  await screen.findByText('Profile saved on this device.');
  fireEvent.changeText(screen.getByLabelText('Full name'), 'Unsaved draft');
  const settingsKey = navigationRef.getCurrentRoute().key;
  fireEvent.press(screen.getByRole('tab', { name: 'Password' }));
  fireEvent.changeText(
    await screen.findByLabelText('Current password'),
    'Password draft',
  );
  fireEvent.press(screen.getByRole('tab', { name: 'Account information' }));
  expect(screen.getByLabelText('Full name').props.value).toBe('Unsaved draft');
  fireEvent.press(screen.getByRole('tab', { name: 'Password' }));
  expect(screen.getByLabelText('Current password').props.value).toBe(
    'Password draft',
  );
  expect(navigationRef.getCurrentRoute().key).toBe(settingsKey);
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));

  fireEvent.press(await screen.findByRole('button', { name: 'Brand Kit' }));
  await screen.findByRole('button', { name: 'Save logo' });
  expectBottomNavigation(screen, 'Account');
  fireEvent.press(screen.getByRole('radio', { name: 'Top left' }));
  expect(
    screen.getByRole('radio', { name: 'Top left' }).props.accessibilityState
      .checked,
  ).toBe(true);
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  fireEvent.press(screen.getByRole('tab', { name: 'Dashboard' }));
  fireEvent.press(
    screen.getByRole('button', { name: 'Notifications, 4 unread' }),
  );
  // The bell opens a popup first; the full page is one tap away.
  expect(await screen.findByTestId('notification-popup')).toBeTruthy();
  fireEvent.press(
    screen.getByRole('button', { name: 'View all notifications' }),
  );
  await screen.findByRole('header', { name: 'Notifications' });
  expectBottomNavigation(screen, 'Dashboard');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Welcome back, Sarah');
  fireEvent.press(screen.getByRole('tab', { name: 'Account' }));
  expect(navigationRef.getRootState().routes.map(route => route.name)).toEqual([
    'Workspace',
  ]);
  expect(
    navigationRef
      .getRootState()
      .routes[0].state.routes.map(route => route.name),
  ).toEqual(workspaceTabs.map(tab => tab.name));
  fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));
  await screen.findByText('Sign in to your workspace');
  expect(screen.getByLabelText('Email address').props.value).toBe('');
  expect(screen.getByLabelText('Password').props.value).toBe('');
  expect(navigationRef.canGoBack()).toBe(false);
}, 30000);
test.each([
  ['wallet', 'Account'],
  ['brand-kit', 'Account'],
  ['account/profile', 'Account'],
  ['account/password', 'Account'],
  ['account/sessions', 'Account'],
  ['notifications', 'Dashboard'],
])(
  'opening %s directly initializes the current tabs and Back destination',
  async (path, selected) => {
    const initialURL = jest
      .spyOn(Linking, 'getInitialURL')
      .mockResolvedValue('xtensoft://' + path);
    await act(async () =>
      session.login({
        accessToken: 'link-test',
        refreshToken: null,
        refreshMode: 'cookie',
        expiresAt: Date.now() + 3600000,
        user: { id: 'link-user' },
        roles: ['member'],
      }),
    );
    screens.push(...registeredScreens);
    try {
      const screen = render(<App />);
      await screen.findByTestId('workspace-bottom-navigation');
      expectBottomNavigation(screen, selected);
      if (path === 'wallet') await screen.findByText('Your plan');
      if (path === 'brand-kit')
        await screen.findByRole('button', { name: 'Save logo' });
      if (path === 'account/password')
        await screen.findByLabelText('Current password');
      if (path === 'account/sessions')
        await screen.findByText('Login sessions');
      fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
      if (selected === 'Account')
        await screen.findByRole('button', { name: 'Brand Kit' });
      else await screen.findByText('Welcome back, Sarah');
      expectBottomNavigation(screen, selected);
      expect(
        navigationRef.getRootState().routes.map(route => route.name),
      ).toEqual(['Workspace']);
    } finally {
      initialURL.mockRestore();
    }
  },
  15000,
);
test('root App opens registered client screens independently of workspace screens', async () => {
  screens.push(
    { name: 'ClientScreen', component: ClientScreen, path: 'client' },
    { name: 'ClientDetails', component: ClientDetails, path: 'client-details' },
  );
  const screen = render(<App />);
  expect(await screen.findByText('Client screen is ready')).toBeTruthy();
  expect(screen.queryByText('Application could not start')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Open details' }));
  expect(await screen.findByText('Client details')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  expect(await screen.findByText('Client screen is ready')).toBeTruthy();
});
