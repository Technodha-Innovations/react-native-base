// created by Lakshit Desai
import React from 'react';
import { Modal } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import { Alert } from '../../src/components/common/CommonComponents';
import WorkspaceAlertHost from '../../src/components/workspace/WorkspaceAlertHost';
import WalletScreen from '../../src/screens/WalletScreen';
import DashboardScreen from '../../src/screens/DashboardScreen';

const wrap = Component =>
  render(
    <ThemeProvider>
      <Component navigation={{ navigate: jest.fn() }} />
      <WorkspaceAlertHost />
    </ThemeProvider>,
  );
test('shared themed alerts render inside Wallet and dismiss on OK', () => {
  const screen = wrap(WalletScreen);
  act(() =>
    Alert.alert(
      'Credits & company plan',
      'Contact your Provider Admin to add credits to this workspace.',
    ),
  );
  expect(screen.getByTestId('workspace-alert')).toBeTruthy();
  expect(
    screen.getByText(
      'Contact your Provider Admin to add credits to this workspace.',
    ),
  ).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'OK' }));
  expect(screen.queryByTestId('workspace-alert')).toBeNull();
});
test('destructive confirmation preserves content on Cancel and removes it only after confirmation', () => {
  const screen = wrap(DashboardScreen);
  fireEvent.press(screen.getByRole('button', { name: 'Delete asset' }));
  fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('button', { name: 'Delete asset' })).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Delete asset' }));
  fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  expect(screen.getByText('No recent content.')).toBeTruthy();
});
test('queued alerts respect non-cancelable dialogs and run each response once', () => {
  const response = jest.fn();
  const screen = render(
    <ThemeProvider>
      <WorkspaceAlertHost />
    </ThemeProvider>,
  );
  act(() => {
    Alert.alert(
      'First alert',
      'Read this',
      [{ text: 'Continue', onPress: response }],
      { cancelable: false },
    );
    Alert.alert('Next alert', 'Then this');
  });
  fireEvent(screen.UNSAFE_getByType(Modal), 'requestClose');
  expect(screen.getByText('First alert')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(response).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Next alert')).toBeTruthy();
});
