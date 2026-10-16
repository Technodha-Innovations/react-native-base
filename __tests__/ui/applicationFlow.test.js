// created by Lakshit Desai
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import App from '../../App';
import {
  AppText,
  AppButton,
  SafeAreaScreen,
} from '../../src/components/common/CommonComponents';
import { screens } from '../../src/navigation/screenRegistry';
import { queryClient } from '../../src/core/api/queryClient';

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
}));
jest.mock('../../src/core/storage/nativeStorage', () => ({
  preferences: {
    read: jest.fn(async () => null),
    save: jest.fn(async () => {}),
  },
  cache: { read: jest.fn(async () => null), save: jest.fn(async () => {}) },
  credentials: { read: jest.fn(async () => null) },
  offlineStorage: {
    read: jest.fn(async () => null),
    save: jest.fn(async () => {}),
    clear: jest.fn(async () => {}),
  },
  clearSessionData: jest.fn(async () => {}),
}));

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

afterEach(() => {
  screens.length = 0;
  queryClient.clear();
});

test('root App bootstraps without backend credentials and opens registered client screens', async () => {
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
